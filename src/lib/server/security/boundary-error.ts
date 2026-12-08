export class BoundaryError extends Error {
	constructor(
		public readonly status: number,
		public readonly code: string,
		message: string
	) {
		super(message);
		this.name = 'BoundaryError';
	}

	to_public_error(): { error: { code: string; message: string } } {
		return { error: { code: this.code, message: this.message } };
	}
}
