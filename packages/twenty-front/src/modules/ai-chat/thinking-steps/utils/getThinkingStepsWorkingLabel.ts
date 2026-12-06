import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { THINKING_STEPS_THINKING_LABEL_KEY } from '@/ai-chat/thinking-steps/constants/ThinkingStepsThinkingLabelKey';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { getThinkingStepLabel } from '@/ai-chat/thinking-steps/utils/getThinkingStepLabel';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { EXECUTE_TOOL_NAME } from '@/ai/constants/ExecuteToolName';
import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';
import { getDisplayedToolName } from '@/ai/utils/tool-display/getDisplayedToolName';

export const getThinkingStepsWorkingLabel = ({
  parts,
  isLastMessageStreaming,
  isTrailingWhileStreaming,
  displayContext,
}: {
  parts: ThinkingStepPart[];
  isLastMessageStreaming: boolean;
  isTrailingWhileStreaming: boolean;
  displayContext: ToolDisplayContext;
}) => {
  const activePart = parts.findLast((part) =>
    isThinkingStepPartActive(part, isLastMessageStreaming),
  );
  const isWorking =
    isLastMessageStreaming &&
    (isDefined(activePart) || isTrailingWhileStreaming);

  const activeToolPart =
    isDefined(activePart) && activePart.type !== 'reasoning'
      ? activePart
      : undefined;
  const isUnresolvedToolCall =
    isDefined(activeToolPart) &&
    getDisplayedToolName(activeToolPart) === EXECUTE_TOOL_NAME;
  const labelledPart = isUnresolvedToolCall ? undefined : activePart;

  return {
    isWorking,
    workingLabelKey: isUnresolvedToolCall
      ? THINKING_STEPS_THINKING_LABEL_KEY
      : (activeToolPart?.toolCallId ?? THINKING_STEPS_THINKING_LABEL_KEY),
    workingLabel: isDefined(labelledPart)
      ? getThinkingStepLabel({
          part: labelledPart,
          isActive: true,
          displayContext,
        })
      : t`Thinking`,
  };
};
