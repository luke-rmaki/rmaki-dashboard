import { z } from 'zod';

export function format_schema_error(error: z.ZodError): Error {
	const details = error.issues
		.map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
		.join('; ');
	return new Error(`Invalid server configuration: ${details}`);
}
