import type { Diagnostics } from '../diagnostics';
import { TwosAdapterError, type TwosTask } from './adapter';

export type TwosMutationOperation = {
	id: string;
	operation: 'create_task' | 'update_task' | 'set_reminder' | 'remove_reminder';
	thing_id?: string;
	list_id?: string;
	expected_updated?: string;
	payload: Record<string, unknown>;
};

type OperationState = 'pending' | 'confirmed' | 'conflict' | 'failed' | 'unresolved';
type MutationOutcome = Exclude<OperationState, 'pending'>;

export type TwosMutationAdapter = {
	get_task(id: string): Promise<TwosTask>;
	create_task?(input: { list_id: string; text: string }): Promise<TwosTask>;
	update_task(input: {
		id: string;
		text?: string;
		completed?: boolean;
		canceled?: boolean;
		list_id?: string;
	}): Promise<TwosTask>;
	set_reminder?(input: { id: string; date: string }): Promise<TwosTask>;
	remove_reminder?(input: { id: string }): Promise<TwosTask>;
};

type OperationRepository = {
	get(id: string): unknown;
	create(input: {
		id: string;
		operation: string;
		thing_id?: string;
		list_id?: string;
		expected_updated?: string;
		payload: unknown;
		state: 'pending';
	}): unknown;
	set_state(id: string, state: OperationState, last_error?: unknown): unknown;
	count_pending?(): number;
};

type ReceiptRepository = {
	get(id: string): { outcome?: unknown; response?: unknown } | undefined;
	record(input: {
		mutation_id: string;
		operation: string;
		outcome: MutationOutcome;
		response?: unknown;
	}): unknown;
};

export type TwosMutationRepositories = {
	operations: OperationRepository;
	receipts: ReceiptRepository;
};

export class TwosMutationCoordinator {
	constructor(
		private readonly adapter: TwosMutationAdapter,
		private readonly repositories: TwosMutationRepositories,
		private readonly diagnostics?: Diagnostics
	) {}

	async apply(operation: TwosMutationOperation) {
		const receipt = this.repositories.receipts.get(operation.id);
		if (receipt) {
			const outcome = receipt.outcome as MutationOutcome;
			this.diagnostics?.record('twos.mutation', {
				operation: operation.operation,
				outcome,
				duplicate: true,
				queue_depth: this.repositories.operations.count_pending?.() ?? 0
			});
			return { outcome, response: receipt.response, duplicate: true };
		}
		if (!this.repositories.operations.get(operation.id)) {
			this.repositories.operations.create({ ...operation, state: 'pending' });
		}

		if (operation.operation !== 'create_task') {
			if (!operation.thing_id)
				return this.#finish(operation, 'failed', undefined, 'missing_thing_id');
			if (operation.expected_updated) {
				try {
					const authoritative = await this.adapter.get_task(operation.thing_id);
					if (authoritative.updated !== operation.expected_updated) {
						return this.#finish(operation, 'conflict', authoritative, 'upstream_changed');
					}
				} catch (error) {
					return this.#adapter_failure(operation, error);
				}
			}
		}

		try {
			const response = await this.#execute(operation);
			return this.#finish(operation, 'confirmed', response);
		} catch (error) {
			return this.#adapter_failure(operation, error);
		}
	}

	async #execute(operation: TwosMutationOperation): Promise<TwosTask> {
		if (operation.operation === 'create_task') {
			if (
				!this.adapter.create_task ||
				!operation.list_id ||
				typeof operation.payload.text !== 'string'
			) {
				throw new TwosAdapterError('rejected');
			}
			return this.adapter.create_task({ list_id: operation.list_id, text: operation.payload.text });
		}
		if (!operation.thing_id) throw new TwosAdapterError('rejected');
		if (operation.operation === 'update_task') {
			return this.adapter.update_task({ id: operation.thing_id, ...operation.payload });
		}
		if (operation.operation === 'set_reminder') {
			if (!this.adapter.set_reminder || typeof operation.payload.date !== 'string') {
				throw new TwosAdapterError('rejected');
			}
			return this.adapter.set_reminder({ id: operation.thing_id, date: operation.payload.date });
		}
		if (!this.adapter.remove_reminder) throw new TwosAdapterError('rejected');
		return this.adapter.remove_reminder({ id: operation.thing_id });
	}

	#adapter_failure(operation: TwosMutationOperation, error: unknown) {
		const outcome: MutationOutcome =
			error instanceof TwosAdapterError && error.kind === 'timeout' ? 'unresolved' : 'failed';
		return this.#finish(
			operation,
			outcome,
			undefined,
			error instanceof TwosAdapterError ? error.kind : 'rejected'
		);
	}

	#finish(
		operation: TwosMutationOperation,
		outcome: MutationOutcome,
		response?: unknown,
		error_code?: string
	) {
		this.repositories.operations.set_state(
			operation.id,
			outcome,
			error_code ? { code: error_code } : undefined
		);
		this.repositories.receipts.record({
			mutation_id: operation.id,
			operation: operation.operation,
			outcome,
			...(response === undefined ? {} : { response })
		});
		this.diagnostics?.record('twos.mutation', {
			operation: operation.operation,
			outcome,
			duplicate: false,
			queue_depth: this.repositories.operations.count_pending?.() ?? 0
		});
		return { outcome, response, duplicate: false };
	}
}
