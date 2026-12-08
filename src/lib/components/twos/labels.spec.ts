import { describe, expect, it } from 'vitest';
import { freshness_label } from './freshness-label';
import { state_label } from './state-label';

describe('TwosView labels', () => {
	it('formats freshness timestamps and retains the missing fallback', () => {
		const fetched_at = '2026-03-18T18:30:00';
		expect(freshness_label(fetched_at)).toBe(
			new Intl.DateTimeFormat(undefined, {
				month: 'short',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit'
			}).format(new Date(fetched_at))
		);
		expect(freshness_label(undefined)).toBe('an earlier refresh');
	});

	it('labels each mutation presentation state', () => {
		expect(state_label({ status: 'pending' })).toBe('Pending');
		expect(state_label({ status: 'confirmed' })).toBe('Synced');
		expect(state_label({ status: 'conflict' })).toBe('Changed in Twos');
		expect(state_label({ status: 'conflict', message: 'Remote changed' })).toBe('Remote changed');
		expect(state_label({ status: 'failed' })).toBe('Not synchronized');
		expect(state_label({ status: 'failed', message: 'Offline' })).toBe('Offline');
	});
});
