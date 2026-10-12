import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
	CallToolRequestSchema,
	ListToolsRequestSchema,
	type Tool
} from '@modelcontextprotocol/sdk/types.js';

export type ToolHostDefinition = {
	name: string;
	description: string;
	input_schema: Record<string, unknown>;
};

export type ToolHostRegistry = {
	list_tools(): readonly ToolHostDefinition[];
	execute(name: string, input: unknown): Promise<Record<string, unknown>>;
};

export function create_dashboard_tool_server(registry: ToolHostRegistry): Server {
	const server = new Server(
		{ name: 'rmaki-dashboard-tools', version: '0.1.0' },
		{ capabilities: { tools: {} } }
	);

	server.setRequestHandler(ListToolsRequestSchema, async () => ({
		tools: registry.list_tools().map((tool) => ({
			name: tool.name,
			description: tool.description,
			inputSchema: tool.input_schema as Tool['inputSchema']
		}))
	}));

	server.setRequestHandler(CallToolRequestSchema, async (request) => {
		try {
			const result = await registry.execute(request.params.name, request.params.arguments ?? {});
			return {
				content: [{ type: 'text' as const, text: JSON.stringify(result) }],
				structuredContent: result
			};
		} catch {
			return {
				isError: true,
				content: [{ type: 'text' as const, text: 'Tool execution failed' }]
			};
		}
	});

	return server;
}
