import type { StoredPushSubscription } from './service-types';

export function to_stored_subscription(row: {
	id: string;
	endpoint: string;
	p256dh: string;
	auth: string;
	preferences: Record<string, boolean>;
	status: 'active' | 'disabled';
	last_success_at: Date | null;
	last_failure_at: Date | null;
	last_error_code: string | null;
}): StoredPushSubscription {
	return {
		id: row.id,
		endpoint: row.endpoint,
		p256dh: row.p256dh,
		auth: row.auth,
		status: row.status,
		preferences: {
			hermes: row.preferences.hermes === true,
			calendar: row.preferences.calendar === true,
			twos: row.preferences.twos === true,
			sync_failures: row.preferences.sync_failures === true
		},
		last_success_at: row.last_success_at,
		last_failure_at: row.last_failure_at,
		last_error_code: row.last_error_code
	};
}
