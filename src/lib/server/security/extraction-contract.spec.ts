import { describe, expect, it } from 'vitest';
import { apply_security_headers } from './apply-security-headers';
import { assert_request_boundary } from './assert-request-boundary';
import { boundary_error_response } from './boundary-error-response';
import { read_bounded_text } from './read-bounded-text';
import { read_validated_json } from './read-validated-json';
import { redact_secrets } from './redact-secrets';
import { request_hostname } from './request-hostname';
import { with_timeout } from './with-timeout';

describe('security helper module boundaries', () => {
	it('exports each selected helper from its destination module', () => {
		expect(apply_security_headers).toBeTypeOf('function');
		expect(assert_request_boundary).toBeTypeOf('function');
		expect(boundary_error_response).toBeTypeOf('function');
		expect(read_bounded_text).toBeTypeOf('function');
		expect(read_validated_json).toBeTypeOf('function');
		expect(redact_secrets).toBeTypeOf('function');
		expect(request_hostname).toBeTypeOf('function');
		expect(with_timeout).toBeTypeOf('function');
	});
});
