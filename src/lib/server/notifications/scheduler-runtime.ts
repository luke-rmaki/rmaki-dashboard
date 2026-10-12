import { calendar_service } from '../calendar/runtime';
import { db } from '../db';
import { server_diagnostics } from '../diagnostics';
import { create_repositories } from '../db/repositories';
import { get_hermes_service } from '../hermes/service';
import {
	CalendarNotificationSource,
	NotificationScheduler,
	OperationalNotificationSource,
	hermes_notification_trigger
} from './scheduler';
import { notification_service } from './runtime';

const poll_interval_ms = 60_000;
const repositories = create_repositories(db);
const scheduler = new NotificationScheduler(
	[
		new CalendarNotificationSource(calendar_service),
		new OperationalNotificationSource(repositories.twos_operations)
	],
	notification_service,
	undefined,
	server_diagnostics
);

let interval: ReturnType<typeof setInterval> | undefined;
let unsubscribe_hermes: (() => void) | undefined;
let running = false;

export function start_notification_scheduler(): void {
	if (interval) return;
	unsubscribe_hermes = get_hermes_service().events.subscribe(0, ({ event }) => {
		const trigger = hermes_notification_trigger(event);
		if (trigger) void notification_service.deliver(trigger);
	});
	interval = setInterval(() => void run_scheduler(), poll_interval_ms);
	interval.unref();
}

export function stop_notification_scheduler(): void {
	if (interval) clearInterval(interval);
	interval = undefined;
	unsubscribe_hermes?.();
	unsubscribe_hermes = undefined;
}

async function run_scheduler(): Promise<void> {
	if (running) return;
	running = true;
	try {
		await scheduler.run_once();
	} finally {
		running = false;
	}
}
