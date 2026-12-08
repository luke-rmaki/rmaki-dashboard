import WebSocket, { type RawData } from 'ws';

export type GatewayConnectionState = 'disconnected' | 'connecting' | 'connected';

export type GatewayEvent = {
	type: string;
	payload: Record<string, unknown>;
};

export type GatewayRequestClient = {
	request<T = unknown>(method: string, params: Record<string, unknown>): Promise<T>;
};

type HermesGatewayOptions = {
	gateway_url: string;
	token: string;
	request_timeout_ms?: number;
	max_payload_bytes?: number;
	reconnect?: boolean;
	reconnect_delay_ms?: number;
};

type PendingRequest = {
	resolve: (value: unknown) => void;
	reject: (error: Error) => void;
	timeout_handle: ReturnType<typeof setTimeout>;
};

type ConnectAttempt = {
	resolve: () => void;
	reject: (error: Error) => void;
};

type ServerRequestHandler = (
	params: Record<string, unknown>,
	request_id: string
) => Promise<unknown>;
type ErrorListener = (error: Error) => void;

export class GatewayRpcError extends Error {
	constructor(
		public readonly code: number,
		message: string,
		public readonly data?: unknown
	) {
		super(message);
		this.name = 'GatewayRpcError';
	}
}

export class HermesGatewayClient implements GatewayRequestClient {
	readonly #options: Required<
		Pick<
			HermesGatewayOptions,
			'request_timeout_ms' | 'max_payload_bytes' | 'reconnect' | 'reconnect_delay_ms'
		>
	> &
		Pick<HermesGatewayOptions, 'gateway_url' | 'token'>;
	readonly #event_listeners = new Set<(event: GatewayEvent) => void>();
	readonly #connection_state_listeners = new Set<(state: GatewayConnectionState) => void>();
	readonly #protocol_error_listeners = new Set<ErrorListener>();
	readonly #server_request_handlers = new Map<string, ServerRequestHandler>();
	readonly #pending_requests = new Map<string, PendingRequest>();
	#socket?: WebSocket;
	#state: GatewayConnectionState = 'disconnected';
	#gateway_capabilities: Record<string, unknown> = {};
	#manual_disconnect = false;
	#reconnect_timer?: ReturnType<typeof setTimeout>;
	#connect_attempt?: ConnectAttempt;

	constructor(options: HermesGatewayOptions) {
		this.#options = {
			...options,
			request_timeout_ms: options.request_timeout_ms ?? 15_000,
			max_payload_bytes: options.max_payload_bytes ?? 1024 * 1024,
			reconnect: options.reconnect ?? true,
			reconnect_delay_ms: options.reconnect_delay_ms ?? 1_000
		};
	}

	get connection_state(): GatewayConnectionState {
		return this.#state;
	}

	get gateway_capabilities(): Readonly<Record<string, unknown>> {
		return this.#gateway_capabilities;
	}

	on_event(listener: (event: GatewayEvent) => void): () => void {
		this.#event_listeners.add(listener);
		return () => this.#event_listeners.delete(listener);
	}

	on_connection_state(listener: (state: GatewayConnectionState) => void): () => void {
		this.#connection_state_listeners.add(listener);
		return () => this.#connection_state_listeners.delete(listener);
	}

	on_protocol_error(listener: ErrorListener): () => void {
		this.#protocol_error_listeners.add(listener);
		return () => this.#protocol_error_listeners.delete(listener);
	}

	on_server_request(method: string, handler: ServerRequestHandler): () => void {
		this.#server_request_handlers.set(method, handler);
		return () => this.#server_request_handlers.delete(method);
	}

	async connect(): Promise<void> {
		if (this.#state === 'connected') return;
		if (this.#connect_attempt) {
			return new Promise<void>((resolve, reject) => {
				const current_attempt = this.#connect_attempt!;
				this.#connect_attempt = {
					resolve: () => {
						current_attempt.resolve();
						resolve();
					},
					reject: (error) => {
						current_attempt.reject(error);
						reject(error);
					}
				};
			});
		}
		this.#manual_disconnect = false;
		return this.#open_connection();
	}

	async disconnect(): Promise<void> {
		this.#manual_disconnect = true;
		if (this.#reconnect_timer) clearTimeout(this.#reconnect_timer);
		this.#reconnect_timer = undefined;
		const socket = this.#socket;
		this.#set_state('disconnected');
		this.#reject_pending(new Error('Hermes Gateway disconnected'));
		if (!socket || socket.readyState === WebSocket.CLOSED) return;
		await new Promise<void>((resolve) => {
			const timeout_handle = setTimeout(() => {
				socket.terminate();
				resolve();
			}, 250);
			socket.once('close', () => {
				clearTimeout(timeout_handle);
				resolve();
			});
			socket.close(1000, 'Client disconnect');
		});
	}

	request<T = unknown>(method: string, params: Record<string, unknown>): Promise<T> {
		const socket = this.#socket;
		if (!socket || socket.readyState !== WebSocket.OPEN) {
			return Promise.reject(new Error('Hermes Gateway is not connected'));
		}
		const id = crypto.randomUUID();
		return new Promise<T>((resolve, reject) => {
			const timeout_handle = setTimeout(() => {
				this.#pending_requests.delete(id);
				reject(new Error(`Hermes Gateway request timed out: ${method}`));
			}, this.#options.request_timeout_ms);
			this.#pending_requests.set(id, {
				resolve: (value) => resolve(value as T),
				reject,
				timeout_handle
			});
			socket.send(JSON.stringify({ jsonrpc: '2.0', id, method, params }), (error) => {
				if (!error) return;
				clearTimeout(timeout_handle);
				this.#pending_requests.delete(id);
				reject(new Error(`Hermes Gateway request could not be sent: ${method}`));
			});
		});
	}

	#open_connection(): Promise<void> {
		this.#set_state('connecting');
		const gateway_url = new URL(this.#options.gateway_url);
		gateway_url.searchParams.set('token', this.#options.token);
		const origin = `${gateway_url.protocol === 'wss:' ? 'https:' : 'http:'}//${gateway_url.host}`;
		const socket = new WebSocket(gateway_url, {
			origin,
			maxPayload: this.#options.max_payload_bytes,
			headers: { 'Sec-WebSocket-Protocol': 'hermes-gateway-v1' }
		});
		this.#socket = socket;
		socket.on('message', (raw_message) => void this.#handle_message(raw_message));
		socket.on('error', () => {
			if (this.#state === 'connecting')
				this.#fail_connect(new Error('Hermes Gateway connection failed'));
		});
		socket.on('close', () => this.#handle_close(socket));

		return new Promise<void>((resolve, reject) => {
			this.#connect_attempt = { resolve, reject };
		});
	}

	async #handle_message(raw_message: RawData): Promise<void> {
		let frame: unknown;
		try {
			frame = JSON.parse(raw_message.toString());
		} catch {
			this.#protocol_failure('Hermes Gateway sent invalid JSON');
			return;
		}
		if (!frame || typeof frame !== 'object' || Array.isArray(frame)) {
			this.#protocol_failure('Hermes Gateway sent an invalid JSON-RPC frame');
			return;
		}
		const rpc_frame = frame as Record<string, unknown>;
		if (rpc_frame.jsonrpc !== '2.0') {
			this.#protocol_failure('Hermes Gateway sent an unsupported JSON-RPC version');
			return;
		}

		if (typeof rpc_frame.id === 'string' && !rpc_frame.method) {
			this.#handle_response(rpc_frame);
			return;
		}
		if (typeof rpc_frame.method !== 'string') {
			this.#protocol_failure('Hermes Gateway frame has no method or response id');
			return;
		}
		if (rpc_frame.method === 'event') {
			await this.#handle_event(rpc_frame.params);
			return;
		}
		if (typeof rpc_frame.id === 'string') {
			await this.#handle_server_request(rpc_frame.id, rpc_frame.method, rpc_frame.params);
		}
	}

	#handle_response(frame: Record<string, unknown>): void {
		const id = frame.id as string;
		const pending_request = this.#pending_requests.get(id);
		if (!pending_request) return;
		this.#pending_requests.delete(id);
		clearTimeout(pending_request.timeout_handle);
		if (frame.error && typeof frame.error === 'object') {
			const rpc_error = frame.error as Record<string, unknown>;
			pending_request.reject(
				new GatewayRpcError(
					typeof rpc_error.code === 'number' ? rpc_error.code : -32000,
					typeof rpc_error.message === 'string'
						? rpc_error.message
						: 'Hermes Gateway request failed',
					rpc_error.data
				)
			);
			return;
		}
		pending_request.resolve(frame.result);
	}

	async #handle_event(params: unknown): Promise<void> {
		if (!params || typeof params !== 'object' || Array.isArray(params)) {
			this.#protocol_failure('Hermes Gateway event has invalid params');
			return;
		}
		const event_params = params as Record<string, unknown>;
		if (typeof event_params.type !== 'string') {
			this.#protocol_failure('Hermes Gateway event has no type');
			return;
		}
		const payload =
			event_params.payload &&
			typeof event_params.payload === 'object' &&
			!Array.isArray(event_params.payload)
				? (event_params.payload as Record<string, unknown>)
				: {};
		const event = { type: event_params.type, payload };
		for (const listener of this.#event_listeners) listener(event);

		if (event.type === 'gateway.ready' && this.#state === 'connecting') {
			try {
				await this.request('client.capabilities', { server_requests: true });
				const capabilities = await this.request<Record<string, unknown>>(
					'gateway.capabilities',
					{}
				);
				if (capabilities.per_session_exclusive_submit !== true) {
					throw new Error('Required Hermes Gateway capability is unavailable');
				}
				this.#gateway_capabilities = capabilities;
				this.#set_state('connected');
				this.#connect_attempt?.resolve();
				this.#connect_attempt = undefined;
			} catch (error) {
				this.#fail_connect(
					error instanceof Error ? error : new Error('Hermes Gateway capability negotiation failed')
				);
				this.#socket?.close(1008, 'Required capability unavailable');
			}
		}
	}

	async #handle_server_request(id: string, method: string, params: unknown): Promise<void> {
		const socket = this.#socket;
		if (!socket || socket.readyState !== WebSocket.OPEN) return;
		const handler = this.#server_request_handlers.get(method);
		if (!handler) {
			socket.send(
				JSON.stringify({
					jsonrpc: '2.0',
					id,
					error: { code: -32601, message: `Unsupported server request: ${method}` }
				})
			);
			return;
		}
		try {
			const request_params =
				params && typeof params === 'object' && !Array.isArray(params)
					? (params as Record<string, unknown>)
					: {};
			const result = await handler(request_params, id);
			socket.send(JSON.stringify({ jsonrpc: '2.0', id, result }));
		} catch {
			socket.send(
				JSON.stringify({
					jsonrpc: '2.0',
					id,
					error: { code: -32000, message: 'Server request could not be answered' }
				})
			);
		}
	}

	#protocol_failure(message: string): void {
		const error = new Error(message);
		for (const listener of this.#protocol_error_listeners) listener(error);
		this.#set_state('disconnected');
		this.#socket?.close(1002, 'Invalid JSON-RPC frame');
	}

	#handle_close(socket: WebSocket): void {
		if (socket !== this.#socket) return;
		this.#socket = undefined;
		this.#set_state('disconnected');
		this.#reject_pending(new Error('Hermes Gateway disconnected'));
		this.#fail_connect(new Error('Hermes Gateway disconnected before becoming ready'));
		if (!this.#manual_disconnect && this.#options.reconnect) this.#schedule_reconnect();
	}

	#schedule_reconnect(): void {
		if (this.#reconnect_timer) return;
		this.#reconnect_timer = setTimeout(() => {
			this.#reconnect_timer = undefined;
			void this.#open_connection().catch(() => this.#schedule_reconnect());
		}, this.#options.reconnect_delay_ms);
	}

	#fail_connect(error: Error): void {
		if (!this.#connect_attempt) return;
		this.#connect_attempt.reject(error);
		this.#connect_attempt = undefined;
	}

	#set_state(state: GatewayConnectionState): void {
		if (this.#state === state) return;
		this.#state = state;
		for (const listener of this.#connection_state_listeners) listener(state);
	}

	#reject_pending(error: Error): void {
		for (const pending_request of this.#pending_requests.values()) {
			clearTimeout(pending_request.timeout_handle);
			pending_request.reject(error);
		}
		this.#pending_requests.clear();
	}
}
