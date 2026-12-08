import { describe, expect, it } from 'vitest';
import { get_tasks_response } from './endpoint/get-tasks-response';
import { invalid_twos_request } from './endpoint/invalid-twos-request';
import { twos_response } from './endpoint/twos-response';
import { execute_twos_tool } from './tool/execute-twos-tool';
import { object_schema } from './tool/object-schema';
import { parse_mutation } from './tool/parse-mutation';

describe('Twos helper module boundaries', () => {
	it('exports each selected helper from its destination module', () => {
		expect(get_tasks_response).toBeTypeOf('function');
		expect(invalid_twos_request).toBeTypeOf('function');
		expect(twos_response).toBeTypeOf('function');
		expect(execute_twos_tool).toBeTypeOf('function');
		expect(object_schema).toBeTypeOf('function');
		expect(parse_mutation).toBeTypeOf('function');
	});
});
