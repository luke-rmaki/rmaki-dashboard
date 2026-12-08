import { parse_mutation } from './parse-mutation';
import { read_schema } from './schemas';
import type { TwosToolService } from './types';

export async function execute_twos_tool(
	name: string,
	input: unknown,
	service: TwosToolService
): Promise<Record<string, unknown>> {
	if (name === 'twos.read_tasks') {
		const parsed = read_schema.safeParse(input);
		if (!parsed.success) throw new Error('Invalid Twos tool input');
		const result = await service.get_tasks(parsed.data);
		return {
			source: result.freshness.source,
			freshness: result.freshness,
			tasks: result.tasks.map((task) => ({ ...task, synchronization: 'confirmed' }))
		};
	}

	const operation = parse_mutation(name, input);
	const result = await service.apply_mutation(operation);
	return {
		source: 'twos',
		synchronization: {
			outcome: result.outcome,
			confirmed: result.outcome === 'confirmed',
			duplicate: result.duplicate
		}
	};
}
