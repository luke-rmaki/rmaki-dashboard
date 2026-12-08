import type { NotificationDeviceStatus, NotificationPreferences } from './types';

export function normalize_status(value: unknown): NotificationDeviceStatus {
	if (!value || typeof value !== 'object') return { state: 'unavailable' };
	const record = value as Record<string, unknown>;
	if (record.status !== 'active' && record.status !== 'disabled') return { state: 'unavailable' };
	return {
		state: record.status,
		id: typeof record.id === 'string' ? record.id : undefined,
		preferences: record.preferences as NotificationPreferences,
		last_success_at: typeof record.last_success_at === 'string' ? record.last_success_at : null,
		last_failure_at: typeof record.last_failure_at === 'string' ? record.last_failure_at : null,
		last_error_code: typeof record.last_error_code === 'string' ? record.last_error_code : null
	};
}
