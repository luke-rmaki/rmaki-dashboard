import type { Diagnostics } from '../diagnostics';
import type { DashboardRepositories } from '../db/repositories';

export type NotificationCategory = 'hermes' | 'calendar' | 'twos' | 'sync_failures';
export type NotificationPreferences = Record<NotificationCategory, boolean>;

export type StoredPushSubscription = {
	id: string;
	endpoint: string;
	p256dh: string;
	auth: string;
	preferences: NotificationPreferences;
	status: 'active' | 'disabled';
	last_success_at?: Date | null;
	last_failure_at?: Date | null;
	last_error_code?: string | null;
};

export type NotificationRepository = {
	upsert(input: {
		endpoint: string;
		p256dh: string;
		auth: string;
		preferences: NotificationPreferences;
	}): StoredPushSubscription;
	get_by_id(id: string): StoredPushSubscription | undefined;
	list_active(): StoredPushSubscription[];
	update_preferences(
		id: string,
		preferences: NotificationPreferences
	): StoredPushSubscription | undefined;
	disable(id: string, error_code?: string): void;
	record_success(id: string, at: Date): void;
	record_failure(id: string, at: Date, error_code: string): void;
	has_delivered(trigger_id: string, subscription_id: string): boolean;
	record_delivered(trigger_id: string, subscription_id: string): void;
};

export type NotificationSender = {
	send(
		subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
		payload: string
	): Promise<unknown>;
};

export type NotificationTrigger = {
	id: string;
	category: NotificationCategory;
	route: '/' | '/calendar' | '/twos' | '/settings';
	title?: string;
	body?: string;
	[key: string]: unknown;
};

type SubscriptionInput = {
	permission: 'granted' | 'default' | 'denied';
	endpoint: string;
	p256dh: string;
	auth: string;
	preferences: NotificationPreferences;
};

export type PublicSubscriptionStatus = {
	id: string;
	status: 'active' | 'disabled';
	preferences: NotificationPreferences;
	last_success_at: Date | null | undefined;
	last_failure_at: Date | null | undefined;
	last_error_code: string | null | undefined;
};

const payloads: Record<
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

export class NotificationService {
	constructor(
		private readonly repository: NotificationRepository,
		private readonly sender: NotificationSender,
		private readonly now: () => Date = () => new Date(),
		private readonly diagnostics?: Diagnostics
	) {}

	subscribe(input: SubscriptionInput): PublicSubscriptionStatus {
		if (input.permission !== 'granted') throw new Error('Notification permission is required');
		return public_status(this.repository.upsert(input));
	}

	get_status(id: string): PublicSubscriptionStatus | undefined {
		const subscription = this.repository.get_by_id(id);
		return subscription ? public_status(subscription) : undefined;
	}

	update_preferences(
		id: string,
		preferences: NotificationPreferences
	): PublicSubscriptionStatus | undefined {
		const subscription = this.repository.update_preferences(id, preferences);
		return subscription ? public_status(subscription) : undefined;
	}

	disable(id: string): void {
		this.repository.disable(id, 'device_unsubscribed');
	}

	async deliver(
		trigger: NotificationTrigger,
		correlation_id?: string
	): Promise<{ sent: number; skipped: number; failed: number }> {
		const result = { sent: 0, skipped: 0, failed: 0 };
		const safe_payload = payloads[trigger.category];
		for (const subscription of this.repository.list_active()) {
			if (
				!subscription.preferences[trigger.category] ||
				this.repository.has_delivered(trigger.id, subscription.id)
			) {
				result.skipped += 1;
				continue;
			}
			try {
				await this.sender.send(
					{
						endpoint: subscription.endpoint,
						keys: { p256dh: subscription.p256dh, auth: subscription.auth }
					},
					JSON.stringify({
						category: trigger.category,
						title: safe_payload.title,
						body: safe_payload.body,
						route: safe_payload.route,
						trigger_id: trigger.id
					})
				);
				const delivered_at = this.now();
				this.repository.record_success(subscription.id, delivered_at);
				this.repository.record_delivered(trigger.id, subscription.id);
				result.sent += 1;
			} catch (error) {
				const failed_at = this.now();
				const status_code = push_status_code(error);
				if (status_code === 404 || status_code === 410) {
					this.repository.record_failure(subscription.id, failed_at, 'subscription_invalid');
					this.repository.disable(subscription.id, 'subscription_invalid');
				} else {
					this.repository.record_failure(subscription.id, failed_at, 'delivery_failed');
				}
				result.failed += 1;
			}
		}
		this.diagnostics?.record(
			'notification.delivery',
			{ category: trigger.category, ...result },
			correlation_id
		);
		return result;
	}
}

export function create_notification_repository(
	repositories: DashboardRepositories
): NotificationRepository {
	const subscriptions = repositories.push_subscriptions;
	const state = repositories.operational_state;
	const delivery_key = (trigger_id: string, subscription_id: string) =>
		`notification-delivery:${subscription_id}:${trigger_id}`;
	return {
		upsert: (input) => to_stored_subscription(subscriptions.upsert(input)),
		get_by_id: (id) => {
			const row = subscriptions.get_by_id(id);
			return row ? to_stored_subscription(row) : undefined;
		},
		list_active: () => subscriptions.list_active().map(to_stored_subscription),
		update_preferences: (id, preferences) => {
			const row = subscriptions.update_preferences(id, preferences);
			return row ? to_stored_subscription(row) : undefined;
		},
		disable: (id, code) => subscriptions.disable(id, code),
		record_success: (id, at) => subscriptions.record_success(id, at),
		record_failure: (id, at, code) => subscriptions.record_failure(id, at, code),
		has_delivered: (trigger_id, subscription_id) =>
			state.get(delivery_key(trigger_id, subscription_id)) === true,
		record_delivered: (trigger_id, subscription_id) => {
			state.set(delivery_key(trigger_id, subscription_id), true);
		}
	};
}

function to_stored_subscription(row: {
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

function public_status(subscription: StoredPushSubscription): PublicSubscriptionStatus {
	return {
		id: subscription.id,
		status: subscription.status,
		preferences: subscription.preferences,
		last_success_at: subscription.last_success_at,
		last_failure_at: subscription.last_failure_at,
		last_error_code: subscription.last_error_code
	};
}

function push_status_code(error: unknown): number | undefined {
	if (!error || typeof error !== 'object' || !('statusCode' in error)) return undefined;
	return typeof error.statusCode === 'number' ? error.statusCode : undefined;
}
