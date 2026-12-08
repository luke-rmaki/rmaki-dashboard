import { describe, expect, it } from 'vitest';
import { status_text } from './status-text';

describe('status_text', () => {
	it('prioritizes connection state then reports each run state', () => {
		expect(status_text('connecting', 'idle')).toBe('Connecting to Hermes');
		expect(status_text('disconnected', 'active')).toBe('Hermes disconnected');
		expect(status_text('connected', 'waiting_request')).toBe('Hermes needs your response');
		expect(status_text('connected', 'uncertain')).toBe('Turn outcome needs reconciliation');
		expect(status_text('connected', 'active')).toBe('Hermes is working');
		expect(status_text('connected', 'idle')).toBe('Ready');
	});
});
