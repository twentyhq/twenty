import { type DynamicToolUIPart, type ToolUIPart } from 'ai';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

type ToolPart = ToolUIPart | DynamicToolUIPart;

export const useLingeringActiveToolPart = ({
  activeToolPart,
  isWorking,
}: {
  activeToolPart: ToolPart | undefined;
  isWorking: boolean;
}) => {
  const [lingeringToolPart, setLingeringToolPart] = useState(activeToolPart);

  if (isDefined(activeToolPart) && activeToolPart !== lingeringToolPart) {
    setLingeringToolPart(activeToolPart);
  }

  return {
    lingeringToolPart: isWorking ? lingeringToolPart : undefined,
    isLingeringToolPartExpiring:
      !isDefined(activeToolPart) && isDefined(lingeringToolPart),
    clearLingeringToolPart: setLingeringToolPart,
  };
};
