import { as_record, type JsonRecord } from './as-record';
import { text_value } from './text-value';

export async function hermes_action(action: JsonRecord): Promise<unknown> {
	const response = await fetch('/api/hermes/actions', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(action)
	});
	const body = as_record(await response.json());
	if (!response.ok) {
		const error = as_record(body.error);
		throw new Error(text_value(error.message, 'Hermes action failed'));
	}
	return body.result;
}
