import type { HermesEventBroker } from '../event-broker';

export type HermesEventService = {
	connect(): Promise<void>;
	events: HermesEventBroker;
};
