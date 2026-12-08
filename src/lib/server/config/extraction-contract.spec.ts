import { describe, expect, it } from 'vitest';
import { format_schema_error } from './format-schema-error';
import { load_server_config } from './load-server-config';
import { parse_csv } from './parse-csv';
import { parse_server_config } from './parse-server-config';
import { parse_twos_args } from './parse-twos-args';
import { parse_url } from './parse-url';

describe('config helper module boundaries', () => {
	it('exports each selected helper from its destination module', () => {
		expect(format_schema_error).toBeTypeOf('function');
		expect(load_server_config).toBeTypeOf('function');
		expect(parse_csv).toBeTypeOf('function');
		expect(parse_server_config).toBeTypeOf('function');
		expect(parse_twos_args).toBeTypeOf('function');
		expect(parse_url).toBeTypeOf('function');
	});
});
