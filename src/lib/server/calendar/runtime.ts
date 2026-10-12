import { OAuth2Client } from 'google-auth-library';
import { server_diagnostics } from '../diagnostics';
import { server_config } from '../runtime';
import { db } from '../db';
import { create_repositories } from '../db/repositories';
import { GoogleCalendarAdapter } from './adapter';
import { CalendarService } from './service';

const oauth_client = new OAuth2Client(
	server_config.google.client_id,
	server_config.google.client_secret
);
oauth_client.setCredentials({ refresh_token: server_config.google.refresh_token });

const adapter = new GoogleCalendarAdapter({
	calendar_ids: server_config.google.calendar_ids,
	get_access_token: async () => {
		const access_token = await oauth_client.getAccessToken();
		if (!access_token.token) throw new Error('Google access token is unavailable');
		return access_token.token;
	}
});

const repositories = create_repositories(db);

export const calendar_service = new CalendarService(
	adapter,
	repositories.snapshots,
	server_diagnostics
);
