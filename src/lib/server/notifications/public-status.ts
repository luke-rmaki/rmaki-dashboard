import type { PublicSubscriptionStatus, StoredPushSubscription } from './service-types';

export function public_status(subscription: StoredPushSubscription): PublicSubscriptionStatus {
	return {
		id: subscription.id,
		status: subscription.status,
		preferences: subscription.preferences,
		last_success_at: subscription.last_success_at,
		last_failure_at: subscription.last_failure_at,
		last_error_code: subscription.last_error_code
	};
}
