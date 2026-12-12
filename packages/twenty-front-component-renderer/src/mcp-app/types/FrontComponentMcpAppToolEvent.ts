import { type CallToolResult } from '@modelcontextprotocol/client';

export type FrontComponentMcpAppToolEvent =
  | { type: 'input-partial'; arguments?: Record<string, unknown> }
  | { type: 'input'; arguments?: Record<string, unknown> }
  | { type: 'result'; result: CallToolResult }
  | { type: 'cancelled'; reason?: string };
