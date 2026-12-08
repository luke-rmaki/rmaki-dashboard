import { OAuth2Client } from 'google-auth-library';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { load_server_config } from '../config';
import { create_database } from '../db/connection';
import { create_repositories } from '../db/repositories';
import { GoogleCalendarAdapter } from '../calendar/adapter';
import { CalendarService } from '../calendar/service';
import { TwosAdapter } from '../twos/adapter';
import { TwosMutationCoordinator } from '../twos/mutation-coordinator';
import { TwosService } from '../twos/service';
import { McpTwosTransport } from '../twos/transport';
import { create_dashboard_tool_server } from './host';
import { DashboardToolRegistry } from './registry';

const config = load_server_config();
const database = create_database(config.database_url);
const repositories = create_repositories(database.db);

const oauth_client = new OAuth2Client(config.google.client_id, config.google.client_secret);
oauth_client.setCredentials({ refresh_token: config.google.refresh_token });
const calendar_adapter = new GoogleCalendarAdapter({
	calendar_ids: config.google.calendar_ids,
	get_access_token: async () => {
		const access_token = await oauth_client.getAccessToken();
		if (!access_token.token) throw new Error('Google access token is unavailable');
		return access_token.token;
	}
});
const calendar_service = new CalendarService(calendar_adapter, repositories.snapshots);

const twos_transport = new McpTwosTransport(config.twos_mcp);
const twos_adapter = new TwosAdapter({ transport: twos_transport });
const twos_mutations = new TwosMutationCoordinator(twos_adapter, {
	operations: repositories.twos_operations,
	receipts: repositories.receipts
});
const twos_service = new TwosService(twos_adapter, repositories.snapshots, twos_mutations);

const registry = new DashboardToolRegistry({ calendar: calendar_service, twos: twos_service });
const server = create_dashboard_tool_server(registry);
const transport = new StdioServerTransport(process.stdin, process.stdout, {
	maxBufferSize: 1024 * 1024
});

try {
	await server.connect(transport);
} catch {
	process.stderr.write('Dashboard tool host failed to start\n');
	process.exitCode = 1;
}
