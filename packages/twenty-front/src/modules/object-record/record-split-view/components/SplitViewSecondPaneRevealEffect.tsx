import { useLayoutEffect, useState } from 'react';
import { useNavigationType } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

export const SplitViewSecondPaneRevealEffect = ({
  revealId,
  revealSecondPane,
}: {
  revealId: string | undefined;
  revealSecondPane: (() => void) | undefined;
}) => {
  const navigationType = useNavigationType();
  const [lastRevealId, setLastRevealId] = useState<string>();
  useLayoutEffect(() => {
    if (
      !isDefined(revealId) ||
      !isDefined(revealSecondPane) ||
      revealId === lastRevealId
    ) {
      return;
    }
    setLastRevealId(revealId);
    if (navigationType !== 'POP') {
      revealSecondPane();
    }
  }, [navigationType, revealId, lastRevealId, revealSecondPane]);
  return null;
};
