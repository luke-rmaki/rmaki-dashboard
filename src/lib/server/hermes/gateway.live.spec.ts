import { describe, expect, it } from 'vitest';
import { HermesBridge } from './bridge';
import { HermesGatewayClient } from './gateway';

const live_url = process.env.HERMES_TEST_URL;
const live_token = process.env.HERMES_TEST_TOKEN;
const live_test = live_url && live_token ? it : it.skip;

describe('Hermes live tunnel contract', () => {
	live_test(
		'connects, negotiates capabilities, and lists sessions',
		async () => {
			const client = new HermesGatewayClient({
				gateway_url: live_url!,
				token: live_token!,
				reconnect: false,
				request_timeout_ms: 5000
			});
			try {
				await client.connect();
				const bridge = new HermesBridge(client);
				expect(await client.request('gateway.capabilities', {})).toBeTypeOf('object');
				expect(await bridge.list_sessions()).toBeTypeOf('object');
			} finally {
				await client.disconnect();
			}
		},
		10_000
	);
});
