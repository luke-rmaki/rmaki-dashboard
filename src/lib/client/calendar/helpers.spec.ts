import { describe, expect, it } from 'vitest';
import { range_end } from './range-end';
import { range_label } from './range-label';
import { start_of_day } from './start-of-day';

describe('Calendar route date helpers', () => {
	it('starts at local midnight without mutating the source date', () => {
		const source = new Date(2026, 2, 18, 14, 45, 30, 123);
		const result = start_of_day(source);

		expect(result.getFullYear()).toBe(2026);
		expect(result.getMonth()).toBe(2);
		expect(result.getDate()).toBe(18);
		expect([
			result.getHours(),
			result.getMinutes(),
			result.getSeconds(),
			result.getMilliseconds()
		]).toEqual([0, 0, 0, 0]);
		expect(source.getHours()).toBe(14);
	});

	it('calculates a seven-day exclusive range end without mutating the start', () => {
		const start = new Date(2026, 2, 18);
		const end = range_end(start);

		expect(end.getDate()).toBe(25);
		expect(start.getDate()).toBe(18);
	});

	it('labels the inclusive dates represented by an exclusive range', () => {
		const start = new Date(2026, 2, 18);
		const end = new Date(2026, 2, 25);
		const formatter = new Intl.DateTimeFormat(undefined, {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});

		expect(range_label(start, end)).toBe(
			`${formatter.format(start)} - ${formatter.format(new Date(end.getTime() - 1))}`
		);
	});
});
