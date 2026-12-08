import type { DashboardRepositories } from '../db/repositories';
import type { NotificationRepository } from './service-types';
import { delivery_key } from './delivery-key';
import { to_stored_subscription } from './to-stored-subscription';

export function create_notification_repository(
	repositories: DashboardRepositories
): NotificationRepository {
	const subscriptions = repositories.push_subscriptions;
	const state = repositories.operational_state;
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
