import { useLingui } from '@lingui/react/macro';
import { getToolName } from 'ai';
import { isDefined } from 'twenty-shared/utils';

import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { getThinkingStepLabel } from '@/ai-chat/thinking-steps/utils/getThinkingStepLabel';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { EXECUTE_TOOL_NAME } from '@/ai/constants/ExecuteToolName';
import { useToolDisplayContext } from '@/ai/hooks/useToolDisplayContext';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

const THINKING_LABEL_KEY = 'thinking';

export const useThinkingStepsWorkingLabel = ({
  parts,
  isLastMessageStreaming,
  isTrailingWhileStreaming,
}: {
  parts: ThinkingStepPart[];
  isLastMessageStreaming: boolean;
  isTrailingWhileStreaming: boolean;
}) => {
  const { t } = useLingui();
  const displayContext = useToolDisplayContext();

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
    unwrapToolInput({
      input: activeToolPart.input,
      toolName: getToolName(activeToolPart),
    }).toolName === EXECUTE_TOOL_NAME;
  const labelledPart = isUnresolvedToolCall ? undefined : activePart;

  return {
    isWorking,
    workingLabelKey: isUnresolvedToolCall
      ? THINKING_LABEL_KEY
      : (activeToolPart?.toolCallId ?? THINKING_LABEL_KEY),
    workingLabel: isDefined(labelledPart)
      ? getThinkingStepLabel({
          part: labelledPart,
          isActive: true,
          displayContext,
        })
      : t`Thinking`,
  };
};
