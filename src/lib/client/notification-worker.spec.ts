import { describe, expect, it } from 'vitest';
import { notification_display, notification_route } from './notification-worker';

describe('notification worker payload handling', () => {
	it('creates a visible notification with a category route and stable deduplication tag', () => {
		expect(
			notification_display({
				category: 'calendar',
				title: 'Calendar reminder',
				body: 'An event is coming up.',
				route: '/calendar',
				trigger_id: 'calendar:event-1'
			})
		).toEqual({
			title: 'Calendar reminder',
			options: {
				body: 'An event is coming up.',
				icon: '/icon-192.png',
				badge: '/icon-192.png',
				tag: 'calendar:event-1',
				data: { route: '/calendar' }
			}
		});
	});

	it('allows only dashboard routes when a notification is opened', () => {
		expect(notification_route({ route: '/twos' })).toBe('/twos');
		expect(notification_route({ route: 'https://attacker.example' })).toBe('/');
		expect(notification_display({ title: 'untrusted' })).toBeUndefined();
	});
});
