export function object_schema(
	properties: Record<string, unknown>,
	required: string[]
): Record<string, unknown> {
	return {
		type: 'object',
		additionalProperties: false,
		properties,
		required
	};
}
