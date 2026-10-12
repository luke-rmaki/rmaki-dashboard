import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ChatDashboard from './ChatDashboard.svelte';
import type { ChatTimelineItem, HermesSessionSummary } from './types';

const sessions: HermesSessionSummary[] = [
	{
		id: 'session-1',
		title: 'Dashboard implementation',
		status: 'streaming',
		detail: 'Streaming now'
	},
	{ id: 'session-2', title: 'Plan weekend tasks', status: 'idle', detail: 'Yesterday' }
];

const timeline: ChatTimelineItem[] = [
	{ id: 'user-1', kind: 'user', text: 'Check the reconnect behavior.' },
	{ id: 'assistant-1', kind: 'assistant', text: 'I found one race.', streaming: true },
	{
		id: 'tool-1',
		kind: 'tool',
		name: 'Run server tests',
		status: 'complete',
		output: '18 tests passed'
	},
	{
		id: 'approval-1',
		kind: 'request',
		request_type: 'approval',
		title: 'Approval required',
		detail: 'Hermes wants to run the production listener check.',
		options: [
			{ value: 'once', label: 'Allow once', primary: true },
			{ value: 'always', label: 'Always allow' },
			{ value: 'deny', label: 'Deny' }
		]
	},
	{
		id: 'clarify-1',
		kind: 'request',
		request_type: 'clarification',
		title: 'Hermes needs a detail',
		detail: 'Which environment should be checked?',
		options: [{ value: 'pi2', label: 'Production on pi2', primary: true }]
	},
	{
		id: 'subagent-1',
		kind: 'subagent',
		name: 'Test reviewer',
		status: 'running',
		detail: 'Reviewing reconnect coverage'
	}
];

describe('ChatDashboard', () => {
	it('renders streamed, tool, request, command, and subagent states without horizontal overflow', async () => {
		const answer_request = vi.fn();
		render(ChatDashboard, {
			sessions,
			selected_session_id: 'session-1',
			connection_state: 'connected',
			run_state: 'waiting_request',
			timeline,
			commands: ['/skills', '/help'],
			on_request_answer: answer_request
		});

		await expect
			.element(page.getByRole('heading', { name: 'Dashboard implementation' }))
			.toBeVisible();
		await expect.element(page.getByText('18 tests passed')).toBeVisible();
		await expect.element(page.getByText('Hermes needs a detail')).toBeVisible();
		await expect.element(page.getByText('Test reviewer')).toBeVisible();
		await expect.element(page.getByRole('button', { name: '/skills' })).toBeVisible();
		await page.getByRole('button', { name: 'Allow once' }).click();
		expect(answer_request).toHaveBeenCalledWith('approval-1', 'approval', 'once', undefined);
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});

	it('submits an idle prompt and disables duplicate submission during an active run', async () => {
		const submit_prompt = vi.fn();
		const view = render(ChatDashboard, {
			sessions,
			selected_session_id: 'session-1',
			connection_state: 'connected',
			run_state: 'idle',
			timeline: [],
			commands: [],
			on_submit_prompt: submit_prompt
		});
		const prompt = page.getByLabelText('Message Hermes');
		await prompt.fill('Run the focused tests');
		await page.getByRole('button', { name: 'Send message' }).click();
		expect(submit_prompt).toHaveBeenCalledWith('Run the focused tests');

		view.rerender({
			sessions,
			selected_session_id: 'session-1',
			connection_state: 'connected',
			run_state: 'active',
			timeline: [],
			commands: [],
			on_submit_prompt: submit_prompt
		});
		await expect.element(page.getByRole('button', { name: 'Send message' })).toBeDisabled();
	});
});
