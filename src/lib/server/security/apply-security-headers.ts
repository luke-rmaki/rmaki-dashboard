export function apply_security_headers(response: Response): Response {
	response.headers.set('cross-origin-opener-policy', 'same-origin');
	response.headers.set('cross-origin-resource-policy', 'same-origin');
	response.headers.set('permissions-policy', 'camera=(), geolocation=(), microphone=()');
	response.headers.set('referrer-policy', 'no-referrer');
	response.headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains');
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('x-frame-options', 'DENY');
	return response;
}
