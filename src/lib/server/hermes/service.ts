import type { ServerConfig } from '../config';
import type { Diagnostics } from '../diagnostics';
import { server_diagnostics } from '../diagnostics';
import { server_config } from '../runtime';
import { HermesBridge } from './bridge';
import { HermesEventBroker } from './event-broker';
import { HermesGatewayClient, type GatewayEvent } from './gateway';
import { InteractiveRequestBroker } from './interactive-requests';
import { SessionCoordinator } from './session-coordinator';

export class HermesService {
	readonly client: HermesGatewayClient;
	readonly bridge: HermesBridge;
	readonly sessions: SessionCoordinator;
	readonly events = new HermesEventBroker();
	readonly requests = new InteractiveRequestBroker((event) => this.events.publish(event));
	#pending_replay_epoch?: string;

	constructor(
		config: Pick<ServerConfig, 'hermes'>,
		private readonly diagnostics?: Diagnostics
	) {
		this.client = new HermesGatewayClient({
			gateway_url: config.hermes.gateway_url,
			token: config.hermes.token
		});
		this.bridge = new HermesBridge(this.client);
		this.sessions = new SessionCoordinator(this.bridge);
		this.sessions.subscribe((event) => this.events.publish(event));
		this.client.on_server_request('approval', (params, request_id) =>
			this.requests.open('approval', request_id, params)
		);
		this.client.on_server_request('clarify', (params, request_id) =>
			this.requests.open('clarify', request_id, params)
		);
		this.client.on_event((event) => {
			if (event.type === 'gateway.ready' && typeof event.payload.replay_epoch === 'string') {
				this.#pending_replay_epoch = event.payload.replay_epoch;
			}
			if (event.type === 'request.cancel') {
				const request_id =
					typeof event.payload.request_id === 'string' ? event.payload.request_id : undefined;
				if (request_id) this.requests.cancel(request_id, 'Hermes cancelled the request');
			}
			this.sessions.handle_event(event);
		});
		this.client.on_connection_state((state) => {
			if (state === 'disconnected') {
				this.sessions.handle_disconnect();
				this.requests.cancel_all('Gateway disconnected');
			}
			if (state === 'connected' && this.#pending_replay_epoch) {
				const replay_epoch = this.#pending_replay_epoch;
				this.#pending_replay_epoch = undefined;
				void this.sessions
					.recover_all(replay_epoch)
					.then((results) => {
						const unresolved_sessions = results.filter((result) => result.unresolved).length;
						if (unresolved_sessions) {
							this.events.publish({
								type: 'gateway.recovery_unresolved',
								payload: { message: 'One or more prompt outcomes remain uncertain' }
							});
						}
						this.diagnostics?.record('hermes.recovery', {
							outcome: unresolved_sessions ? 'unresolved' : 'recovered',
							unresolved_sessions
						});
					})
					.catch(() => {
						this.events.publish({
							type: 'gateway.recovery_failed',
							payload: { message: 'Hermes session recovery failed' }
						});
						this.diagnostics?.record('hermes.recovery', { outcome: 'failed' });
					});
			}
			this.diagnostics?.record('hermes.connection', { state });
			this.events.publish({ type: 'gateway.connection', payload: { state } });
		});
	}

	connect(): Promise<void> {
		return this.client.connect();
	}

	disconnect(): Promise<void> {
		return this.client.disconnect();
	}

	answer_interactive_request(request_id: string, result: Record<string, unknown>): boolean {
		return this.requests.answer(request_id, result);
	}

	subscribe(listener: (event: GatewayEvent) => void): () => void {
		return this.client.on_event(listener);
	}
}

let hermes_service: HermesService | undefined;

export function get_hermes_service(): HermesService {
	hermes_service ??= new HermesService(server_config, server_diagnostics);
	return hermes_service;
}
