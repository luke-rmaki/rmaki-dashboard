import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it, vi } from 'vitest';
import { create_dashboard_tool_server, type ToolHostRegistry } from './host';

const definition = {
	name: 'calendar.read_events',
	description: 'Read events',
	input_schema: {
		type: 'object',
		additionalProperties: false,
		properties: {},
		required: []
	}
};

describe('dashboard MCP tool host', () => {
	it('lists registry definitions and returns structured tool results over MCP', async () => {
		const registry: ToolHostRegistry = {
			list_tools: vi.fn(() => [definition]),
			execute: vi.fn(async () => ({
				source: 'google_calendar',
				freshness: { status: 'current' }
			}))
		};
		const [client_transport, server_transport] = InMemoryTransport.createLinkedPair();
		const server = create_dashboard_tool_server(registry);
		const client = new Client({ name: 'host-test', version: '1.0.0' });
		await Promise.all([server.connect(server_transport), client.connect(client_transport)]);

		const listed = await client.listTools();
		const result = await client.callTool({ name: 'calendar.read_events', arguments: {} });

		expect(listed.tools).toEqual([
			expect.objectContaining({
				name: 'calendar.read_events',
				inputSchema: definition.input_schema
			})
		]);
		expect(result.structuredContent).toMatchObject({ source: 'google_calendar' });
		expect(registry.execute).toHaveBeenCalledWith('calendar.read_events', {});
		await client.close();
		await server.close();
	});

	it('returns a generic MCP tool error without implementation details', async () => {
		const registry: ToolHostRegistry = {
			list_tools: () => [definition],
			execute: vi.fn(async () => {
				throw new Error('database-password-secret');
			})
		};
		const [client_transport, server_transport] = InMemoryTransport.createLinkedPair();
		const server = create_dashboard_tool_server(registry);
		const client = new Client({ name: 'host-test', version: '1.0.0' });
		await Promise.all([server.connect(server_transport), client.connect(client_transport)]);

		const result = await client.callTool({ name: 'calendar.read_events', arguments: {} });

		expect(result.isError).toBe(true);
		expect(JSON.stringify(result)).not.toContain('database-password-secret');
		await client.close();
		await server.close();
	});
});
