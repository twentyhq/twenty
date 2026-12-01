import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { useLingeringActiveToolPart } from '@/ai-chat/thinking-steps/hooks/useLingeringActiveToolPart';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { getThinkingStepLabel } from '@/ai-chat/thinking-steps/utils/getThinkingStepLabel';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { EXECUTE_TOOL_NAME } from '@/ai/constants/ExecuteToolName';
import { useToolDisplayContext } from '@/ai/hooks/useToolDisplayContext';
import { unwrapToolPartInput } from '@/ai/utils/tool-display/unwrapToolPartInput';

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

  const isUnresolvedToolCall =
    isDefined(activePart) &&
    activePart.type !== 'reasoning' &&
    unwrapToolPartInput(activePart).toolName === EXECUTE_TOOL_NAME;
  const labelledActivePart = isUnresolvedToolCall ? undefined : activePart;

  const {
    lingeringToolPart,
    isLingeringToolPartExpiring,
    clearLingeringToolPart,
  } = useLingeringActiveToolPart({
    activeToolPart:
      labelledActivePart?.type === 'reasoning' ? undefined : labelledActivePart,
    isWorking,
  });

  const workingLabelPart = lingeringToolPart ?? labelledActivePart;

  return {
    isWorking,
    workingLabelKey: lingeringToolPart?.toolCallId ?? 'thinking',
    workingLabel: isDefined(workingLabelPart)
      ? getThinkingStepLabel({
          part: workingLabelPart,
          isActive: true,
          displayContext,
        })
      : t`Thinking`,
    isLingeringToolPartExpiring,
    clearLingeringToolPart,
  };
};
