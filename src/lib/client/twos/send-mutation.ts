import type { QueuedTwosMutation } from './queue';

export async function send_mutation(mutation: QueuedTwosMutation) {
	const response = await fetch('/api/twos', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({
			id: mutation.id,
			operation: mutation.operation,
			...(mutation.thing_id ? { thing_id: mutation.thing_id } : {}),
			...(mutation.list_id ? { list_id: mutation.list_id } : {}),
			...(mutation.expected_updated ? { expected_updated: mutation.expected_updated } : {}),
			payload: mutation.payload
		})
	});
	if (response.status >= 500) throw new Error('Twos is unavailable');
	const result = (await response.json()) as {
		outcome?: 'confirmed' | 'conflict' | 'failed' | 'unresolved';
	};
	if (!result.outcome) throw new Error('Twos returned an invalid mutation response');
	return { outcome: result.outcome };
}
