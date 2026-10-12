import type { HermesBridge } from './bridge';
import type { GatewayEvent } from './gateway';

type SessionCursor = {
	replay_epoch: string;
	sequence: number;
	needs_recovery: boolean;
};

type RecoveryResult = {
	mode: 'replay' | 'history';
	events: GatewayEvent[];
	unresolved: boolean;
};

type AdmissionProof = { kind: 'row'; row_id: number } | { kind: 'unproven'; nonce: string };

function contains_row_id(value: unknown, row_id: number): boolean {
	if (Array.isArray(value)) return value.some((entry) => contains_row_id(entry, row_id));
	if (!value || typeof value !== 'object') return false;
	for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
		if ((key === 'row_id' || key === 'user_row_id') && entry === row_id) return true;
		if (contains_row_id(entry, row_id)) return true;
	}
	return false;
}

function gateway_events_from(value: unknown): GatewayEvent[] {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
	const events = (value as Record<string, unknown>).events;
	if (!Array.isArray(events)) return [];
	return events.filter((entry): entry is GatewayEvent => {
		if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
		const candidate = entry as Record<string, unknown>;
		return (
			typeof candidate.type === 'string' &&
			Boolean(candidate.payload) &&
			typeof candidate.payload === 'object' &&
			!Array.isArray(candidate.payload)
		);
	});
}

export class SessionCoordinator {
	readonly #active_sessions = new Map<string, AdmissionProof>();
	readonly #uncertain_sessions = new Map<string, AdmissionProof>();
	readonly #cursors = new Map<string, SessionCursor>();
	readonly #seen_event_keys = new Map<string, Set<string>>();
	readonly #listeners = new Set<(event: GatewayEvent) => void>();

	constructor(private readonly bridge: HermesBridge) {}

	subscribe(listener: (event: GatewayEvent) => void): () => void {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}

	is_uncertain(session_id: string): boolean {
		return this.#uncertain_sessions.has(session_id);
	}

	handle_disconnect(): void {
		for (const [session_id, admission_proof] of this.#active_sessions) {
			this.#uncertain_sessions.set(session_id, admission_proof);
		}
		this.#active_sessions.clear();
	}

	async submit_prompt(session_id: string, prompt: string): Promise<unknown> {
		if (this.#uncertain_sessions.has(session_id)) {
			throw new Error(
				'Session submit outcome is uncertain; recover history before submitting again'
			);
		}
		if (this.#active_sessions.has(session_id)) {
			throw new Error('Session already has an active run');
		}
		const unproven_admission: AdmissionProof = {
			kind: 'unproven',
			nonce: crypto.randomUUID()
		};
		this.#active_sessions.set(session_id, unproven_admission);
		try {
			const result = await this.bridge.submit_prompt(session_id, prompt);
			if (result && typeof result === 'object' && !Array.isArray(result)) {
				const user_row_id = (result as Record<string, unknown>).user_row_id;
				if (typeof user_row_id === 'number' && Number.isSafeInteger(user_row_id)) {
					this.#active_sessions.set(session_id, { kind: 'row', row_id: user_row_id });
				}
			}
			return result;
		} catch (error) {
			this.#active_sessions.delete(session_id);
			this.#uncertain_sessions.set(session_id, unproven_admission);
			throw error;
		}
	}

	handle_event(event: GatewayEvent): void {
		const session_id =
			typeof event.payload.session_id === 'string' ? event.payload.session_id : undefined;
		if (!session_id) {
			this.#emit(event);
			return;
		}

		if (event.type === 'message.complete' || event.type === 'session.interrupted') {
			this.#active_sessions.delete(session_id);
			this.#uncertain_sessions.delete(session_id);
		}

		const replay_epoch =
			typeof event.payload.replay_epoch === 'string' ? event.payload.replay_epoch : undefined;
		const sequence =
			typeof event.payload.seq === 'number' && Number.isSafeInteger(event.payload.seq)
				? event.payload.seq
				: undefined;
		if (!replay_epoch || sequence === undefined || sequence < 0) {
			this.#emit_once(session_id, event);
			return;
		}

		const cursor = this.#cursors.get(session_id);
		if (cursor && cursor.replay_epoch === replay_epoch) {
			if (sequence <= cursor.sequence) return;
			if (sequence > cursor.sequence + 1) {
				cursor.needs_recovery = true;
				return;
			}
		}
		if (cursor && cursor.replay_epoch !== replay_epoch) {
			cursor.needs_recovery = true;
			return;
		}

		this.#cursors.set(session_id, {
			replay_epoch,
			sequence,
			needs_recovery: false
		});
		this.#emit_once(session_id, event);
	}

	async recover_all(replay_epoch: string): Promise<RecoveryResult[]> {
		const session_ids = new Set([
			...this.#cursors.keys(),
			...this.#active_sessions.keys(),
			...this.#uncertain_sessions.keys()
		]);
		return Promise.all(
			[...session_ids].map((session_id) => this.recover_session(session_id, replay_epoch))
		);
	}

	async recover_session(session_id: string, replay_epoch: string): Promise<RecoveryResult> {
		const admission_proof = this.#uncertain_sessions.get(session_id);
		const cursor = this.#cursors.get(session_id);
		const use_history = !cursor || cursor.replay_epoch !== replay_epoch;
		const response = use_history
			? await this.bridge.get_history(session_id)
			: await this.bridge.get_events_since(session_id, cursor.sequence);
		const events = gateway_events_from(response);

		if (use_history) {
			this.#seen_event_keys.set(session_id, new Set());
			this.#cursors.set(session_id, {
				replay_epoch,
				sequence: 0,
				needs_recovery: false
			});
		}
		for (const event of events) this.handle_event(event);
		const recovered_cursor = this.#cursors.get(session_id);
		if (recovered_cursor) recovered_cursor.needs_recovery = false;
		const uncertainty_resolved =
			!admission_proof ||
			(admission_proof.kind === 'row' && contains_row_id(response, admission_proof.row_id));
		if (uncertainty_resolved) this.#uncertain_sessions.delete(session_id);
		return {
			mode: use_history ? 'history' : 'replay',
			events,
			unresolved: !uncertainty_resolved
		};
	}

	#emit_once(session_id: string, event: GatewayEvent): void {
		const seen_keys = this.#seen_event_keys.get(session_id) ?? new Set<string>();
		this.#seen_event_keys.set(session_id, seen_keys);
		const stable_payload_id =
			typeof event.payload.request_id === 'string'
				? event.payload.request_id
				: typeof event.payload.id === 'string'
					? event.payload.id
					: '';
		const key =
			typeof event.payload.event_id === 'string'
				? event.payload.event_id
				: `${String(event.payload.replay_epoch ?? '')}:${String(event.payload.seq ?? '')}:${event.type}:${stable_payload_id}`;
		if (seen_keys.has(key)) return;
		seen_keys.add(key);
		this.#emit(event);
	}

	#emit(event: GatewayEvent): void {
		for (const listener of this.#listeners) listener(event);
	}
}
