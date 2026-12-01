import { type DynamicToolUIPart, type ToolUIPart } from 'ai';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { THINKING_GAP_BEFORE_SHOWING_MS } from '@/ai-chat/thinking-steps/constants/ThinkingGapBeforeShowingMs';

type ToolPart = ToolUIPart | DynamicToolUIPart;

export const useLingeringActiveToolPart = ({
  activeToolPart,
  isWorking,
}: {
  activeToolPart: ToolPart | undefined;
  isWorking: boolean;
}): ToolPart | undefined => {
  const [lingeringToolPart, setLingeringToolPart] = useState(activeToolPart);

  if (isDefined(activeToolPart) && activeToolPart !== lingeringToolPart) {
    setLingeringToolPart(activeToolPart);
  }

  useEffect(() => {
    if (isDefined(activeToolPart) || !isDefined(lingeringToolPart)) {
      return;
    }

    const timeout = setTimeout(
      () => setLingeringToolPart(undefined),
      THINKING_GAP_BEFORE_SHOWING_MS,
    );

    return () => clearTimeout(timeout);
  }, [activeToolPart, lingeringToolPart]);

  return isWorking ? lingeringToolPart : undefined;
};
