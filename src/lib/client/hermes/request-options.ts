import { as_record, type JsonRecord } from './as-record';
import { text_value } from './text-value';

export function request_options(
	payload: JsonRecord,
	request_type: 'approval' | 'clarification'
): Array<{ value: string; label: string; primary?: boolean }> {
	if (Array.isArray(payload.options)) {
		return payload.options.flatMap((entry, index) => {
			if (typeof entry === 'string') return [{ value: entry, label: entry, primary: index === 0 }];
			const option = as_record(entry);
			const value = text_value(option.value);
			if (!value) return [];
			return [
				{
					value,
					label: text_value(option.label, value),
					primary: option.primary === true || index === 0
				}
			];
		});
	}
	return request_type === 'approval'
		? [
				{ value: 'once', label: 'Allow once', primary: true },
				{ value: 'always', label: 'Always allow' },
				{ value: 'deny', label: 'Deny' }
			]
		: [{ value: 'continue', label: 'Continue', primary: true }];
}
