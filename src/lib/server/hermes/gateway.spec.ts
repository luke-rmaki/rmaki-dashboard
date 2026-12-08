import { WebSocketServer, type WebSocket } from 'ws';
import { afterEach, describe, expect, it } from 'vitest';
import { HermesGatewayClient, type GatewayEvent } from './gateway';

const servers: WebSocketServer[] = [];
const clients: HermesGatewayClient[] = [];

afterEach(async () => {
	await Promise.all(clients.splice(0).map((client) => client.disconnect()));
	await Promise.all(
		servers.splice(0).map(
			(server) =>
				new Promise<void>((resolve) => {
					for (const socket of server.clients) socket.terminate();
					server.close(() => resolve());
				})
		)
	);
});

function create_server(on_connection: (socket: WebSocket) => void) {
	const server = new WebSocketServer({ port: 0, handleProtocols: () => false });
	servers.push(server);
	server.on('connection', on_connection);
	const address = server.address();
	if (!address || typeof address === 'string') throw new Error('Expected TCP address');
	return { server, url: `ws://127.0.0.1:${address.port}/api/ws` };
}

function send_ready(socket: WebSocket, replay_epoch = 'epoch-1') {
	socket.send(
		JSON.stringify({
			jsonrpc: '2.0',
			method: 'event',
			params: {
				type: 'gateway.ready',
				payload: { heartbeat: true, change_events: true, replay_epoch }
			}
		})
	);
}

function answer_requests(socket: WebSocket, methods: Record<string, unknown> = {}) {
	socket.on('message', (raw_message) => {
		const frame = JSON.parse(raw_message.toString()) as {
			id?: string;
			method?: string;
			params?: unknown;
		};
		if (!frame.id || !frame.method) return;
		const result = methods[frame.method] ?? {};
		socket.send(JSON.stringify({ jsonrpc: '2.0', id: frame.id, result }));
	});
}

describe('HermesGatewayClient', () => {
	it('negotiates server requests, normalizes events, and answers approvals', async () => {
		let received_approval_response: unknown;
		const { url } = create_server((socket) => {
			send_ready(socket);
			answer_requests(socket, {
				'client.capabilities': { server_requests: ['approval', 'clarify'] },
				'gateway.capabilities': { per_session_exclusive_submit: true }
			});
			socket.on('message', (raw_message) => {
				const frame = JSON.parse(raw_message.toString()) as Record<string, unknown>;
				if (frame.id === 'server-request-1' && 'result' in frame)
					received_approval_response = frame.result;
			});
		});
		const client = new HermesGatewayClient({
			gateway_url: url,
			token: 'test-token',
			request_timeout_ms: 1000,
			reconnect: false
		});
		clients.push(client);
		const events: GatewayEvent[] = [];
		client.on_event((event) => events.push(event));
		client.on_server_request('approval', async () => ({ choice: 'once' }));

		await client.connect();
		expect(await client.request('gateway.capabilities', {})).toEqual({
			per_session_exclusive_submit: true
		});

		const socket = [...servers[0].clients][0];
		socket.send(
			JSON.stringify({
				jsonrpc: '2.0',
				method: 'event',
				params: { type: 'message.delta', payload: { session_id: 'session-1', text: 'Hello' } }
			})
		);
		socket.send(
			JSON.stringify({
				jsonrpc: '2.0',
				id: 'server-request-1',
				method: 'approval',
				params: { session_id: 'session-1', command: 'echo safe' }
			})
		);

		await expect.poll(() => events.some((event) => event.type === 'message.delta')).toBe(true);
		await expect.poll(() => received_approval_response).toEqual({ choice: 'once' });
	});

	it('fails closed when required submission exclusivity is not advertised', async () => {
		const { url } = create_server((socket) => {
			send_ready(socket);
			answer_requests(socket, {
				'client.capabilities': {},
				'gateway.capabilities': { per_session_exclusive_submit: false }
			});
		});
		const client = new HermesGatewayClient({
			gateway_url: url,
			token: 'test-token',
			request_timeout_ms: 1000,
			reconnect: false
		});
		clients.push(client);

		await expect(client.connect()).rejects.toThrow(/capability/i);
	});

	it('rejects malformed frames and reports a protocol error without leaking the token', async () => {
		const { url } = create_server((socket) => {
			send_ready(socket);
			answer_requests(socket, {
				'client.capabilities': {},
				'gateway.capabilities': { per_session_exclusive_submit: true }
			});
		});
		const client = new HermesGatewayClient({
			gateway_url: url,
			token: 'do-not-log-this-token',
			request_timeout_ms: 1000,
			reconnect: false
		});
		clients.push(client);
		const protocol_errors: string[] = [];
		client.on_protocol_error((error) => protocol_errors.push(error.message));

		await client.connect();
		const socket = [...servers[0].clients][0];
		socket.send('{not-json');

		await expect.poll(() => protocol_errors.length).toBe(1);
		expect(protocol_errors[0]).not.toContain('do-not-log-this-token');
		expect(client.connection_state).toBe('disconnected');
	});

	it('reconnects after an unexpected close and emits the new replay epoch', async () => {
		let connection_count = 0;
		const { url } = create_server((socket) => {
			connection_count += 1;
			send_ready(socket, `epoch-${connection_count}`);
			answer_requests(socket, {
				'client.capabilities': {},
				'gateway.capabilities': { per_session_exclusive_submit: true }
			});
		});
		const client = new HermesGatewayClient({
			gateway_url: url,
			token: 'test-token',
			request_timeout_ms: 1000,
			reconnect: true,
			reconnect_delay_ms: 5
		});
		clients.push(client);
		const epochs: string[] = [];
		client.on_event((event) => {
			if (event.type === 'gateway.ready' && typeof event.payload.replay_epoch === 'string') {
				epochs.push(event.payload.replay_epoch);
			}
		});

		await client.connect();
		[...servers[0].clients][0].close(1012, 'restart');

		await expect.poll(() => connection_count).toBe(2);
		await expect.poll(() => epochs).toEqual(['epoch-1', 'epoch-2']);
		await expect.poll(() => client.connection_state).toBe('connected');
	});
});
