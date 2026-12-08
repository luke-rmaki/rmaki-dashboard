import type { Diagnostics } from '../diagnostics';
import { payloads } from './payloads';
import { public_status } from './public-status';
import { push_status_code } from './push-status-code';
import type {
	NotificationPreferences,
	NotificationRepository,
	NotificationSender,
	NotificationTrigger,
	PublicSubscriptionStatus,
	SubscriptionInput
} from './service-types';

export type {
	NotificationCategory,
	NotificationPreferences,
	NotificationRepository,
	NotificationSender,
	NotificationTrigger,
	PublicSubscriptionStatus,
	StoredPushSubscription
} from './service-types';
export { create_notification_repository } from './create-notification-repository';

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
