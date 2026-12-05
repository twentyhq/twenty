import { type McpUiHostContext } from '@modelcontextprotocol/ext-apps';
import { type FrontComponentExecutionContext } from 'twenty-sdk/front-component';

export const getFrontComponentMcpAppColorScheme = (
  hostContext: McpUiHostContext | undefined,
): FrontComponentExecutionContext['colorScheme'] =>
  hostContext?.theme === 'dark' ? 'dark' : 'light';
