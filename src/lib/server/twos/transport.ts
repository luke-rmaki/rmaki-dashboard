import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import {
	StreamableHTTPClientTransport,
	StreamableHTTPError
} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { ServerConfig } from '../config';
import { TwosAdapterError, type TwosTransport } from './adapter';

export class McpTwosTransport implements TwosTransport {
	#client_promise?: Promise<Client>;

	constructor(private readonly config: ServerConfig['twos_mcp']) {}

	async call(name: string, input: Record<string, unknown>, signal: AbortSignal): Promise<unknown> {
		try {
			const client = await this.#client();
			const result = await client.callTool({ name, arguments: input }, undefined, { signal });
			if (result.isError) throw new Error('Twos tool rejected the request');
			if (result.structuredContent !== undefined) return result.structuredContent;
			if (!Array.isArray(result.content)) throw new Error('Twos returned an invalid response');
			const text = result.content
				.flatMap((entry: unknown) =>
					entry &&
					typeof entry === 'object' &&
					(entry as Record<string, unknown>).type === 'text' &&
					typeof (entry as Record<string, unknown>).text === 'string'
						? [(entry as Record<string, string>).text]
						: []
				)
				.join('\n');
			if (!text) throw new Error('Twos returned an empty response');
			return JSON.parse(text) as unknown;
		} catch (error) {
			if (error instanceof StreamableHTTPError && (error.code === 401 || error.code === 403)) {
				throw new TwosAdapterError('authentication');
			}
			throw error;
		}
	}

	async close(): Promise<void> {
		const client = await this.#client_promise;
		this.#client_promise = undefined;
		await client?.close();
	}

	async #client(): Promise<Client> {
		if (!this.#client_promise) {
			this.#client_promise = this.#connect().catch((error) => {
				this.#client_promise = undefined;
				throw error;
			});
		}
		return this.#client_promise;
	}

	async #connect(): Promise<Client> {
		const client = new Client({ name: 'rmaki-dashboard', version: '0.1.0' });
		const transport =
			this.config.type === 'stdio'
				? new StdioClientTransport({
						command: this.config.command,
						args: this.config.args,
						stderr: 'pipe'
					})
				: new StreamableHTTPClientTransport(new URL(this.config.url), {
						requestInit: this.config.auth_token
							? { headers: { authorization: `Bearer ${this.config.auth_token}` } }
							: undefined
					});
		await client.connect(transport);
		return client;
	}
}
