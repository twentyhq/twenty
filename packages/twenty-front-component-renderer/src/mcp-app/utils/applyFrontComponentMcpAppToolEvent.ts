import { isPlainObject } from 'twenty-shared/utils';

import { type FrontComponentMcpAppToolCallProgress } from '@/mcp-app/types/FrontComponentMcpAppToolCallProgress';
import { type FrontComponentMcpAppToolEvent } from '@/mcp-app/types/FrontComponentMcpAppToolEvent';
import { getCallToolResultText } from '@/mcp-app/utils/getCallToolResultText';

export const applyFrontComponentMcpAppToolEvent = (
  toolCallProgress: FrontComponentMcpAppToolCallProgress,
  event: FrontComponentMcpAppToolEvent,
): FrontComponentMcpAppToolCallProgress => {
  switch (event.type) {
    case 'input-partial':
      return {
        ...toolCallProgress,
        status: 'input-streaming',
        input: event.arguments,
      };
    case 'input':
      return {
        ...toolCallProgress,
        status: 'input-available',
        input: event.arguments ?? {},
      };
    case 'result':
      return event.result.isError === true
        ? {
            ...toolCallProgress,
            status: 'output-error',
            errorText: getCallToolResultText(event.result),
          }
        : {
            ...toolCallProgress,
            status: 'output-available',
            output: isPlainObject(event.result.structuredContent)
              ? event.result.structuredContent
              : undefined,
          };
    case 'cancelled':
      return {
        ...toolCallProgress,
        status: 'output-error',
        errorText: event.reason,
      };
  }
};
