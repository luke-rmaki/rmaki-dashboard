import { describe, expect, it } from 'vitest';
import { variables } from './env';

type StandardSchema = {
	'~standard': { validate(value: string | undefined): { value?: unknown; issues?: unknown[] } };
};

function validate_optional_environment_variable(name: 'TWOS_MCP_COMMAND' | 'TWOS_MCP_ARGS_JSON') {
	const schema = variables[name].schema as StandardSchema;
	return schema['~standard'].validate(undefined);
}

describe('environment declarations', () => {
	it('allows HTTP-only Twos configuration without stdio transport fields', () => {
		expect(validate_optional_environment_variable('TWOS_MCP_COMMAND')).toEqual({
			value: undefined
		});
		expect(validate_optional_environment_variable('TWOS_MCP_ARGS_JSON')).toEqual({
			value: undefined
		});
	});
});
