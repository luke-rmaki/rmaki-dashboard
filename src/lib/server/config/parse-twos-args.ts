export function parse_twos_args(value: string): string[] {
	let parsed_value: unknown;
	try {
		parsed_value = JSON.parse(value);
	} catch {
		throw new Error('Invalid server configuration: TWOS_MCP_ARGS_JSON: must be valid JSON');
	}
	if (!Array.isArray(parsed_value) || !parsed_value.every((entry) => typeof entry === 'string')) {
		throw new Error(
			'Invalid server configuration: TWOS_MCP_ARGS_JSON: must be an array of strings'
		);
	}
	return parsed_value;
}
