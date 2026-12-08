import type { NotificationCategory, NotificationTrigger } from './service-types';

export const payloads: Record<
	NotificationCategory,
	{ title: string; body: string; route: NotificationTrigger['route'] }
> = {
	hermes: { title: 'Hermes update', body: 'A turn needs your attention.', route: '/' },
	calendar: { title: 'Calendar reminder', body: 'An event is coming up.', route: '/calendar' },
	twos: { title: 'Twos reminder', body: 'A household task is due.', route: '/twos' },
	sync_failures: {
		title: 'Sync needs attention',
		body: 'A dashboard update still has not synchronized.',
		route: '/settings'
	}
};
