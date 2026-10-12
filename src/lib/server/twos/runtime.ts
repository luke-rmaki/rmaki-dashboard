import { server_diagnostics } from '../diagnostics';
import { server_config } from '../runtime';
import { db } from '../db';
import { create_repositories } from '../db/repositories';
import { TwosAdapter } from './adapter';
import { TwosMutationCoordinator } from './mutation-coordinator';
import { TwosService } from './service';
import { McpTwosTransport } from './transport';

const transport = new McpTwosTransport(server_config.twos_mcp);
const adapter = new TwosAdapter({ transport });
const repositories = create_repositories(db);
const mutations = new TwosMutationCoordinator(
	adapter,
	{
		operations: repositories.twos_operations,
		receipts: repositories.receipts
	},
	server_diagnostics
);

export const twos_service = new TwosService(
	adapter,
	repositories.snapshots,
	mutations,
	server_diagnostics
);
