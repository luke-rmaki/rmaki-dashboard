export function delivery_key(trigger_id: string, subscription_id: string): string {
	return `notification-delivery:${subscription_id}:${trigger_id}`;
}
