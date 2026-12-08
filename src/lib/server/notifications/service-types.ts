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

export type SubscriptionInput = {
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
