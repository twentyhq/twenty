import { isString } from '@sniptt/guards';
import { EXECUTE_TOOL_TOOL_NAME } from 'twenty-shared/ai';

// MCP hosts ask the user before a destructiveHint call, so the call itself carries their approval
export const getMcpApprovedToolName = ({
  toolName,
  toolArguments,
}: {
  toolName: string;
  toolArguments?: Record<string, unknown>;
}): string =>
  toolName === EXECUTE_TOOL_TOOL_NAME && isString(toolArguments?.toolName)
    ? toolArguments.toolName
    : toolName;
