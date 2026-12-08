export type NotificationPreferences = {
	hermes: boolean;
	calendar: boolean;
	twos: boolean;
	sync_failures: boolean;
};

export type NotificationDeviceStatus = {
	state: 'idle' | 'denied' | 'active' | 'disabled' | 'unavailable';
	id?: string;
	preferences?: NotificationPreferences;
	last_success_at?: string | null;
	last_failure_at?: string | null;
	last_error_code?: string | null;
};

export type BrowserSubscription = {
	endpoint: string;
	keys: { p256dh: string; auth: string };
};

export type NotificationClientBoundary = {
	permission(): NotificationPermission;
	request_permission(): Promise<NotificationPermission>;
	get_subscription(): Promise<BrowserSubscription | undefined>;
	subscribe(application_server_key: Uint8Array): Promise<BrowserSubscription>;
	unsubscribe(): Promise<boolean>;
	fetch: typeof fetch;
	storage: {
		get(key: string): string | undefined;
		set(key: string, value: string): void;
		remove(key: string): void;
	};
};
