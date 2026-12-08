import type { TwosMutationOperation } from '../mutation-coordinator';
import type { TwosTasksResult } from '../service';

export type TwosToolService = {
	get_tasks(input: {
		limit: number;
		list_id?: string;
		completed?: boolean;
	}): Promise<TwosTasksResult>;
	apply_mutation(operation: TwosMutationOperation): Promise<{
		outcome: unknown;
		duplicate: boolean;
		response?: unknown;
	}>;
};
