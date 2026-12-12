import { isPlainObject } from 'twenty-shared/utils';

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
