import type { GatewayEvent } from './gateway';

type PendingInteractiveRequest = {
	resolve: (result: unknown) => void;
	reject: (error: Error) => void;
};

export class InteractiveRequestBroker {
	readonly #pending_requests = new Map<string, PendingInteractiveRequest>();

	constructor(private readonly publish: (event: GatewayEvent) => void) {}

	open(method: 'approval' | 'clarify', request_id: string, params: Record<string, unknown>) {
		this.cancel(request_id, 'Interactive request was replaced');
		const request_type = method === 'clarify' ? 'clarification' : 'approval';
		const answer = new Promise<unknown>((resolve, reject) => {
			this.#pending_requests.set(request_id, { resolve, reject });
		});
		this.publish({
			type: 'request.opened',
			payload: { ...params, request_id, request_type }
		});
		return answer;
	}

	answer(request_id: string, result: Record<string, unknown>): boolean {
		const pending_request = this.#pending_requests.get(request_id);
		if (!pending_request) return false;
		this.#pending_requests.delete(request_id);
		pending_request.resolve(result);
		return true;
	}

	cancel(request_id: string, reason: string): boolean {
		const pending_request = this.#pending_requests.get(request_id);
		if (!pending_request) return false;
		this.#pending_requests.delete(request_id);
		pending_request.reject(new Error(reason));
		this.publish({ type: 'request.cancel', payload: { request_id, reason } });
		return true;
	}

	cancel_all(reason: string): void {
		for (const request_id of [...this.#pending_requests.keys()]) this.cancel(request_id, reason);
	}
}
