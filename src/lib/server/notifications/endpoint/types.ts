import type { NotificationService } from '../service';

export type NotificationEndpointService = Pick<
	NotificationService,
	'subscribe' | 'get_status' | 'update_preferences' | 'disable'
>;
