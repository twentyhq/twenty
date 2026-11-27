import { isPlainObject } from 'twenty-shared/utils';

// an answer posts no message, so the call's own output is the only record of who decided on it
export const addDecidedByToToolResult = ({
  toolResult,
  workspaceMemberId,
}: {
  toolResult: Record<string, unknown>;
  workspaceMemberId: string;
}): Record<string, unknown> =>
  isPlainObject(toolResult.result)
    ? {
        ...toolResult,
        result: {
          ...toolResult.result,
          decidedByWorkspaceMemberId: workspaceMemberId,
        },
      }
    : toolResult;
