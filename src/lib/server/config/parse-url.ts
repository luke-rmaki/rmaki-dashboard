export function parse_url(name: string, value: string, protocols: string[]): URL {
	let parsed_url: URL;
	try {
		parsed_url = new URL(value);
	} catch {
		throw new Error(`Invalid server configuration: ${name}: must be a valid URL`);
	}

	if (!protocols.includes(parsed_url.protocol)) {
		throw new Error(
			`Invalid server configuration: ${name}: protocol must be ${protocols.join(' or ')}`
		);
	}
	return parsed_url;
}
