import { isNonEmptyString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { type QueuedToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/types/queued-tool-call-answer.type';

export const readQueuedToolCallAnswer = (
  toolOutput: unknown,
): QueuedToolCallAnswer | null => {
  if (!isPlainObject(toolOutput) || !isPlainObject(toolOutput.queuedAnswer)) {
    return null;
  }

  const { output, workspaceMemberId, applicationId } = toolOutput.queuedAnswer;

  return isPlainObject(output) && isNonEmptyString(workspaceMemberId)
    ? {
        output,
        workspaceMemberId,
        applicationId: isNonEmptyString(applicationId) ? applicationId : null,
      }
    : null;
};
