import { z } from 'zod';

const stable_id = z.string().trim().min(1).max(256);

export const action_schema = z.discriminatedUnion('action', [
	z.object({ action: z.literal('list_sessions') }).strict(),
	z
		.object({
			action: z.literal('create_session'),
			cwd: z.string().trim().min(1).max(1024).optional()
		})
		.strict(),
	z.object({ action: z.literal('resume_session'), session_id: stable_id }).strict(),
	z.object({ action: z.literal('open_session'), session_id: stable_id }).strict(),
	z.object({ action: z.literal('close_session'), session_id: stable_id }).strict(),
	z.object({ action: z.literal('session_status'), session_id: stable_id }).strict(),
	z.object({ action: z.literal('history'), session_id: stable_id }).strict(),
	z
		.object({ action: z.literal('recover'), session_id: stable_id, replay_epoch: stable_id })
		.strict(),
	z
		.object({
			action: z.literal('submit_prompt'),
			session_id: stable_id,
			prompt: z.string().trim().min(1).max(12_000)
		})
		.strict(),
	z.object({ action: z.literal('list_commands'), session_id: stable_id.optional() }).strict(),
	z
		.object({
			action: z.literal('dispatch_command'),
			session_id: stable_id,
			command: z.string().trim().min(1).max(1024)
		})
		.strict(),
	z.object({ action: z.literal('delegation_status') }).strict(),
	z.object({ action: z.literal('list_subagents'), session_id: stable_id }).strict(),
	z
		.object({
			action: z.literal('interrupt_subagent'),
			session_id: stable_id,
			subagent_id: stable_id
		})
		.strict(),
	z
		.object({
			action: z.literal('steer_subagent'),
			session_id: stable_id,
			subagent_id: stable_id,
			instruction: z.string().trim().min(1).max(4000)
		})
		.strict(),
	z.object({ action: z.literal('interrupt_session'), session_id: stable_id }).strict(),
	z
		.object({
			action: z.literal('answer_request'),
			request_id: stable_id,
			result: z.record(z.string(), z.unknown())
		})
		.strict(),
	z
		.object({
			action: z.literal('respond_approval'),
			session_id: stable_id,
			request_id: stable_id,
			choice: z.enum(['once', 'session', 'always', 'deny'])
		})
		.strict(),
	z
		.object({
			action: z.literal('lock_clarification'),
			request_id: stable_id,
			question_id: stable_id,
			answer: z.unknown()
		})
		.strict()
]);

export type HermesAction = z.infer<typeof action_schema>;
