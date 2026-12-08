import {
	calendar_read_tool,
	execute_calendar_read,
	type CalendarToolService
} from '../calendar/tool';
import { execute_twos_tool, twos_tools, type TwosToolService } from '../twos/tool';

export type DashboardToolErrorCode = 'unsupported_tool' | 'invalid_input' | 'execution_failed';

export class DashboardToolError extends Error {
	constructor(readonly code: DashboardToolErrorCode) {
		super(
			code === 'unsupported_tool'
				? 'Unsupported tool'
				: code === 'invalid_input'
					? 'Invalid tool input'
					: 'Tool execution failed'
		);
		this.name = 'DashboardToolError';
	}
}

type DashboardToolServices = {
	calendar: CalendarToolService;
	twos: TwosToolService;
};

const dashboard_tools = [calendar_read_tool, ...twos_tools] as const;
const tool_names = new Set<string>(dashboard_tools.map(({ name }) => name));

export class DashboardToolRegistry {
	constructor(private readonly services: DashboardToolServices) {}

	list_tools() {
		return dashboard_tools;
	}

	async execute(name: string, input: unknown): Promise<Record<string, unknown>> {
		if (!tool_names.has(name)) throw new DashboardToolError('unsupported_tool');
		try {
			if (name === calendar_read_tool.name) {
				return await execute_calendar_read(input, this.services.calendar);
			}
			return await execute_twos_tool(name, input, this.services.twos);
		} catch (error) {
			if (error instanceof DashboardToolError) throw error;
			if (
				error instanceof Error &&
				/invalid .*tool input|range must|range cannot exceed/i.test(error.message)
			) {
				throw new DashboardToolError('invalid_input');
			}
			throw new DashboardToolError('execution_failed');
		}
	}
}
