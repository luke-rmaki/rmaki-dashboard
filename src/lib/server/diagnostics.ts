import { randomUUID } from 'node:crypto';

type DiagnosticFields = {
	'request.completed': { method: string; status: number; duration_ms: number };
	'hermes.connection': { state: string };
	'hermes.recovery': {
		outcome: 'recovered' | 'unresolved' | 'failed';
		unresolved_sessions?: number;
	};
	'integration.refresh': {
		source: 'google_calendar' | 'twos';
		freshness: 'current' | 'stale' | 'unavailable';
		outcome: 'success' | 'fallback' | 'failed';
		item_count?: number;
	};
	'twos.mutation': {
		operation: string;
		outcome: 'confirmed' | 'conflict' | 'failed' | 'unresolved';
		duplicate: boolean;
		queue_depth: number;
	};
	'notification.scheduler': {
		triggers: number;
		sent: number;
		skipped: number;
		failed: number;
		source_failures: number;
	};
	'notification.delivery': {
		category: 'hermes' | 'calendar' | 'twos' | 'sync_failures';
		sent: number;
		skipped: number;
		failed: number;
	};
};

type DiagnosticEvent = keyof DiagnosticFields;
type DiagnosticRecord = { event: DiagnosticEvent; correlation_id: string } & Record<
	string,
	unknown
>;
type DiagnosticWriter = (record: DiagnosticRecord) => void;

const allowed_fields: { [Event in DiagnosticEvent]: readonly (keyof DiagnosticFields[Event])[] } = {
	'request.completed': ['method', 'status', 'duration_ms'],
	'hermes.connection': ['state'],
	'hermes.recovery': ['outcome', 'unresolved_sessions'],
	'integration.refresh': ['source', 'freshness', 'outcome', 'item_count'],
	'twos.mutation': ['operation', 'outcome', 'duplicate', 'queue_depth'],
	'notification.scheduler': ['triggers', 'sent', 'skipped', 'failed', 'source_failures'],
	'notification.delivery': ['category', 'sent', 'skipped', 'failed']
};

export type Diagnostics = {
	record(event: string, fields: Record<string, unknown>, correlation_id?: string): void;
};

export function create_diagnostics(
	write: DiagnosticWriter,
	create_correlation_id: () => string = randomUUID
): Diagnostics {
	return {
		record(event, fields, correlation_id = create_correlation_id()) {
			if (!is_diagnostic_event(event)) return;
			const record: DiagnosticRecord = { event, correlation_id };
			for (const field of allowed_fields[event]) {
				if (field in fields && fields[field] !== undefined) record[field] = fields[field];
			}
			write(record);
		}
	};
}

export const server_diagnostics = create_diagnostics((record) => {
	console.info(JSON.stringify(record));
});

function is_diagnostic_event(event: string): event is DiagnosticEvent {
	return event in allowed_fields;
}
