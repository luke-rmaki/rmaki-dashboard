import { z } from 'zod';

const task_schema = z
	.object({
		id: z.string().min(1),
		list_id: z.string().min(1),
		type: z.literal('todo'),
		text: z.string(),
		completed: z.boolean().default(false),
		canceled: z.boolean().default(false),
		tags: z.array(z.string()).optional(),
		note: z.string().optional(),
		url: z.string().optional(),
		created: z.string(),
		updated: z.string()
	})
	.strip();

const task_page_schema = z.object({
	things: z.array(task_schema),
	has_more: z.boolean()
});

const create_task_schema = z
	.object({ list_id: z.string().min(1), text: z.string().trim().min(1).max(2_000) })
	.strict();
const update_task_schema = z
	.object({
		id: z.string().min(1),
		text: z.string().trim().min(1).max(2_000).optional(),
		completed: z.boolean().optional(),
		canceled: z.boolean().optional(),
		list_id: z.string().min(1).optional()
	})
	.strict()
	.refine(
		(value) => Object.keys(value).some((key) => key !== 'id'),
		'At least one update is required'
	);
const reminder_schema = z
	.object({ id: z.string().min(1), date: z.string().datetime({ offset: true }) })
	.strict();
const id_schema = z.string().min(1);

export type TwosTask = z.infer<typeof task_schema>;
export type TwosAdapterErrorKind = 'timeout' | 'rejected' | 'malformed' | 'authentication';

export class TwosAdapterError extends Error {
	constructor(readonly kind: TwosAdapterErrorKind) {
		super(
			kind === 'timeout'
				? 'Twos request timed out'
				: kind === 'authentication'
					? 'Twos authorization failed'
					: kind === 'malformed'
						? 'Twos returned an invalid response'
						: 'Twos rejected the request'
		);
		this.name = 'TwosAdapterError';
	}
}

export type TwosTransport = {
	call(name: string, input: Record<string, unknown>, signal: AbortSignal): Promise<unknown>;
};

type TwosAdapterOptions = {
	transport: TwosTransport;
	timeout_ms?: number;
};

export class TwosAdapter {
	readonly #transport: TwosTransport;
	readonly #timeout_ms: number;

	constructor(options: TwosAdapterOptions) {
		this.#transport = options.transport;
		this.#timeout_ms = options.timeout_ms ?? 10_000;
	}

	async list_tasks(input: {
		limit: number;
		list_id?: string;
		completed?: boolean;
	}): Promise<TwosTask[]> {
		const query = z
			.object({
				limit: z.number().int().min(1).max(200),
				list_id: z.string().min(1).optional(),
				completed: z.boolean().optional()
			})
			.strict()
			.parse(input);
		const tasks: TwosTask[] = [];
		let page = 0;
		let has_more = true;
		while (has_more && tasks.length < query.limit) {
			const page_result = task_page_schema.safeParse(
				await this.#call('list_things', {
					page,
					type: 'todo',
					...(query.list_id ? { list_id: query.list_id } : {}),
					...(query.completed === undefined ? {} : { completed: query.completed })
				})
			);
			if (!page_result.success) throw new TwosAdapterError('malformed');
			const result = page_result.data;
			tasks.push(...result.things.slice(0, query.limit - tasks.length));
			has_more = result.has_more;
			page += 1;
		}
		return tasks;
	}

	async get_task(id: string): Promise<TwosTask> {
		return this.#extract_task(await this.#call('get_thing', { id: id_schema.parse(id) }));
	}

	async create_task(input: z.input<typeof create_task_schema>): Promise<TwosTask> {
		const validated = create_task_schema.parse(input);
		return this.#extract_task(await this.#call('create_thing', { ...validated, type: 'todo' }));
	}

	async update_task(input: z.input<typeof update_task_schema>): Promise<TwosTask> {
		return this.#extract_task(await this.#call('update_thing', update_task_schema.parse(input)));
	}

	async set_reminder(input: z.input<typeof reminder_schema>): Promise<TwosTask> {
		return this.#extract_task(await this.#call('set_reminder', reminder_schema.parse(input)));
	}

	async remove_reminder(input: { id: string }): Promise<TwosTask> {
		return this.#extract_task(
			await this.#call('remove_reminder', { id: id_schema.parse(input.id) })
		);
	}

	#extract_task(value: unknown): TwosTask {
		const wrapped = z.object({ thing: task_schema }).safeParse(value);
		if (wrapped.success) return wrapped.data.thing;
		const direct = task_schema.safeParse(value);
		if (direct.success) return direct.data;
		throw new TwosAdapterError('malformed');
	}

	async #call(name: string, input: Record<string, unknown>): Promise<unknown> {
		const abort_controller = new AbortController();
		const timeout_handle = setTimeout(
			() => abort_controller.abort(new Error('Twos request timed out')),
			this.#timeout_ms
		);
		try {
			return await this.#transport.call(name, input, abort_controller.signal);
		} catch (error) {
			if (abort_controller.signal.aborted) throw new TwosAdapterError('timeout');
			if (error instanceof TwosAdapterError) throw error;
			if (error instanceof z.ZodError) throw new TwosAdapterError('malformed');
			throw new TwosAdapterError('rejected');
		} finally {
			clearTimeout(timeout_handle);
		}
	}
}
