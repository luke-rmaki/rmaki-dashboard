import web_push from 'web-push';
import { db } from '../db';
import { server_diagnostics } from '../diagnostics';
import { create_repositories } from '../db/repositories';
import { server_config } from '../runtime';
import { create_notification_repository, NotificationService } from './service';

web_push.setVapidDetails(
	server_config.vapid.subject,
	server_config.vapid.public_key,
	server_config.vapid.private_key
);

const repositories = create_repositories(db);
const repository = create_notification_repository(repositories);

export const notification_service = new NotificationService(
	repository,
	{ send: (subscription, payload) => web_push.sendNotification(subscription, payload) },
	undefined,
	server_diagnostics
);
