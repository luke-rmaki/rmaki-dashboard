import { afterEach, describe, expect, it, vi } from 'vitest';
import { applies_to_selected_session } from './applies-to-selected-session';
import { as_record } from './as-record';
import { hermes_action } from './hermes-action';
import { normalize_history } from './normalize-history';
import { normalize_sessions } from './normalize-sessions';
import { replace_or_append } from './replace-or-append';
import { request_options } from './request-options';
import { text_value } from './text-value';

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('root chat page helpers', () => {
	it('parses records and text without accepting arrays or non-string values', () => {
		const record = { value: 'kept' };
		expect(as_record(record)).toBe(record);
		expect(as_record(['not', 'a', 'record'])).toEqual({});
		expect(as_record(null)).toEqual({});
		expect(text_value('Hermes', 'fallback')).toBe('Hermes');
		expect(text_value(42, 'fallback')).toBe('fallback');
	});

	it('posts Hermes actions and returns the result', async () => {
		const fetch_mock = vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ result: { session_id: 'session-1' } }), {
				status: 200,
				headers: { 'content-type': 'application/json' }
			})
		);
		vi.stubGlobal('fetch', fetch_mock);

		await expect(hermes_action({ action: 'create_session' })).resolves.toEqual({
			session_id: 'session-1'
		});
		expect(fetch_mock).toHaveBeenCalledWith('/api/hermes/actions', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ action: 'create_session' })
		});
	});

	it('surfaces the Hermes error message or fallback', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ error: { message: 'Session unavailable' } }), {
					status: 503,
					headers: { 'content-type': 'application/json' }
				})
			)
		);
		await expect(hermes_action({ action: 'history' })).rejects.toThrow('Session unavailable');

		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ error: {} }), {
					status: 500,
					headers: { 'content-type': 'application/json' }
				})
			)
		);
		await expect(hermes_action({ action: 'history' })).rejects.toThrow('Hermes action failed');
	});

	it('normalizes session arrays and wrapped session results', () => {
		expect(
			normalize_sessions({
				sessions: [
					{ session_id: 'streaming', title: 'Live', status: 'running' },
					{ id: 'waiting', status: 'waiting', detail: 'Needs approval' },
					{ id: 'failed', status: 'failed' },
					{ id: 'other', status: 'unknown' },
					{ title: 'Missing id' }
				]
			})
		).toEqual([
			{ id: 'streaming', title: 'Live', status: 'streaming', detail: 'Streaming now' },
			{
				id: 'waiting',
				title: 'Untitled session',
				status: 'waiting',
				detail: 'Needs approval'
			},
			{ id: 'failed', title: 'Untitled session', status: 'failed', detail: 'Ready' },
			{ id: 'other', title: 'Untitled session', status: 'idle', detail: 'Ready' }
		]);
		expect(normalize_sessions([{ id: 'direct' }])).toEqual([
			{ id: 'direct', title: 'Untitled session', status: 'idle', detail: 'Ready' }
		]);
	});

	it('normalizes user and assistant history only', () => {
		expect(
			normalize_history({
				history: [
					{ id: 'user-1', role: 'user', content: 'Hello' },
					{ role: 'assistant', text: 'Hi' },
					{ role: 'tool', text: 'ignored' },
					{ role: 'assistant', text: '' }
				]
			})
		).toEqual([
			{ id: 'user-1', kind: 'user', text: 'Hello' },
			{ id: 'history-1', kind: 'assistant', text: 'Hi' }
		]);
	});

	it('purely replaces an existing timeline item or appends a new one', () => {
		const timeline = [
			{ id: 'user-1', kind: 'user' as const, text: 'Hello' },
			{ id: 'assistant-1', kind: 'assistant' as const, text: 'Old' }
		];
		const replacement = { id: 'assistant-1', kind: 'assistant' as const, text: 'New' };
		const replaced = replace_or_append(timeline, replacement);
		const appended = replace_or_append(timeline, {
			id: 'status-1',
			kind: 'status',
			text: 'Ready'
		});

		expect(replaced).toEqual([timeline[0], replacement]);
		expect(appended).toEqual([...timeline, { id: 'status-1', kind: 'status', text: 'Ready' }]);
		expect(timeline[1]).toEqual({ id: 'assistant-1', kind: 'assistant', text: 'Old' });
	});

	it('matches unscoped events or the explicitly selected session', () => {
		expect(applies_to_selected_session({}, 'session-1')).toBe(true);
		expect(applies_to_selected_session({ session_id: 'session-1' }, 'session-1')).toBe(true);
		expect(applies_to_selected_session({ session_id: 'session-2' }, 'session-1')).toBe(false);
	});

	it('normalizes request options and supplies request-type defaults', () => {
		expect(
			request_options(
				{
					options: [
						'Allow',
						{ value: 'deny', label: 'No', primary: true },
						{ label: 'Missing value' }
					]
				},
				'approval'
			)
		).toEqual([
			{ value: 'Allow', label: 'Allow', primary: true },
			{ value: 'deny', label: 'No', primary: true }
		]);
		expect(request_options({}, 'approval')).toEqual([
			{ value: 'once', label: 'Allow once', primary: true },
			{ value: 'always', label: 'Always allow' },
			{ value: 'deny', label: 'Deny' }
		]);
		expect(request_options({}, 'clarification')).toEqual([
			{ value: 'continue', label: 'Continue', primary: true }
		]);
	});
});
