import type { NewQueuedTwosMutation, QueuedTwosMutation, TwosMutationQueue } from './queue';

type MutationOutcome = 'confirmed' | 'conflict' | 'failed' | 'unresolved';
type SendMutation = (
	mutation: QueuedTwosMutation
) => Promise<{ outcome: MutationOutcome; response?: unknown }>;

type VisibilityEventTarget = EventTarget & { visibilityState: DocumentVisibilityState };

type RetryCoordinatorOptions = {
	queue: TwosMutationQueue;
	send: SendMutation;
	lifecycle_target?: EventTarget;
	document_target?: VisibilityEventTarget;
	register_background_sync?: () => Promise<void>;
	on_change?: () => void | Promise<void>;
};

export class TwosRetryCoordinator {
	readonly #queue: TwosMutationQueue;
	readonly #send: SendMutation;
	readonly #lifecycle_target?: EventTarget;
	readonly #document_target?: VisibilityEventTarget;
	readonly #register_background_sync: () => Promise<void>;
	readonly #on_change: () => void | Promise<void>;
	#retry_promise?: Promise<void>;
	#started = false;

	readonly #online_listener = () => void this.retry();
	readonly #resume_listener = () => void this.retry();
	readonly #visibility_listener = () => {
		if (this.#document_target?.visibilityState === 'visible') void this.retry();
	};

	constructor(options: RetryCoordinatorOptions) {
		this.#queue = options.queue;
		this.#send = options.send;
		this.#lifecycle_target =
			options.lifecycle_target ?? (typeof window === 'undefined' ? undefined : window);
		this.#document_target =
			options.document_target ??
			(typeof document === 'undefined' ? undefined : (document as VisibilityEventTarget));
		this.#register_background_sync =
			options.register_background_sync ?? register_background_sync_if_supported;
		this.#on_change = options.on_change ?? (() => undefined);
	}

	async start(): Promise<void> {
		if (!this.#started) {
			this.#started = true;
			this.#lifecycle_target?.addEventListener('online', this.#online_listener);
			this.#lifecycle_target?.addEventListener('pageshow', this.#resume_listener);
			this.#document_target?.addEventListener('visibilitychange', this.#visibility_listener);
		}
		await this.#request_background_sync();
		await this.retry();
	}

	stop(): void {
		if (!this.#started) return;
		this.#started = false;
		this.#lifecycle_target?.removeEventListener('online', this.#online_listener);
		this.#lifecycle_target?.removeEventListener('pageshow', this.#resume_listener);
		this.#document_target?.removeEventListener('visibilitychange', this.#visibility_listener);
	}

	async enqueue(input: NewQueuedTwosMutation): Promise<QueuedTwosMutation> {
		const queued = await this.#queue.enqueue(input);
		await this.#on_change();
		await this.#request_background_sync();
		void this.retry();
		return queued;
	}

	retry(): Promise<void> {
		if (!this.#retry_promise) {
			this.#retry_promise = this.#run_retry().finally(() => {
				this.#retry_promise = undefined;
			});
		}
		return this.#retry_promise;
	}

	async #run_retry(): Promise<void> {
		const mutations = await this.#queue.list();
		for (const mutation of mutations) {
			if (mutation.state !== 'pending') continue;
			await this.#queue.record_attempt(mutation.id);
			try {
				const result = await this.#send(mutation);
				await this.#queue.set_state(
					mutation.id,
					result.outcome,
					result.outcome === 'confirmed' ? undefined : { code: result.outcome }
				);
				await this.#on_change();
			} catch {
				await this.#queue.set_state(mutation.id, 'pending', { code: 'offline' });
				await this.#on_change();
				break;
			}
		}
	}

	async #request_background_sync(): Promise<void> {
		try {
			await this.#register_background_sync();
		} catch {
			// Foreground retries remain authoritative when Background Sync is absent or denied.
		}
	}
}

async function register_background_sync_if_supported(): Promise<void> {
	if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
	const registration = await navigator.serviceWorker.ready;
	const sync = (
		registration as ServiceWorkerRegistration & {
			sync?: { register(tag: string): Promise<void> };
		}
	).sync;
	if (sync) await sync.register('twos-mutations');
}
