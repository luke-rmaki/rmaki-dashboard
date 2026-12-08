export function redact_secrets(message: string, secrets: Array<string | undefined>): string {
	let redacted_message = message;
	const present_secrets = secrets
		.filter((secret): secret is string => Boolean(secret))
		.sort((left, right) => right.length - left.length);
	for (const secret of present_secrets) {
		redacted_message = redacted_message.replaceAll(secret, '[REDACTED]');
	}
	return redacted_message;
}
