import { isPlainObject } from 'twenty-shared/utils';

import { type FrontComponentMcpAppToolCallProgress } from '@/mcp-app/types/FrontComponentMcpAppToolCallProgress';
import { type FrontComponentMcpAppToolEvent } from '@/mcp-app/types/FrontComponentMcpAppToolEvent';
import { getCallToolResultText } from '@/mcp-app/utils/getCallToolResultText';

const getToolCallProgressUpdate = (
  event: FrontComponentMcpAppToolEvent,
): Partial<FrontComponentMcpAppToolCallProgress> => {
  switch (event.type) {
    case 'input-partial':
      return { status: 'input-streaming', input: event.arguments };
    case 'input':
      return { status: 'input-available', input: event.arguments ?? {} };
    case 'result':
      return event.result.isError
        ? {
            status: 'output-error',
            errorText: getCallToolResultText(event.result),
          }
        : {
            status: 'output-available',
            output: isPlainObject(event.result.structuredContent)
              ? event.result.structuredContent
              : undefined,
          };
    case 'cancelled':
      return { status: 'output-error', errorText: event.reason };
  }
};

export const applyFrontComponentMcpAppToolEvent = ({
  toolCallProgress,
  event,
}: {
  toolCallProgress: FrontComponentMcpAppToolCallProgress;
  event: FrontComponentMcpAppToolEvent;
}): FrontComponentMcpAppToolCallProgress => ({
  ...toolCallProgress,
  ...getToolCallProgressUpdate(event),
});
