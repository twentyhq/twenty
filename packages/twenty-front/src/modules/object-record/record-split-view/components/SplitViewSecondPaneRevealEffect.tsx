import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useLayoutEffect, useState } from 'react';
import { useNavigationType } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { getNextHiddenSplitViewPane } from '@/object-record/record-split-view/utils/getNextHiddenSplitViewPane';

export const SplitViewSecondPaneRevealEffect = ({
  revealId,
  objectMetadataId,
}: {
  revealId: string | undefined;
  objectMetadataId: string | undefined;
}) => {
  const store = useStore();
  const navigationType = useNavigationType();
  const [lastRevealId, setLastRevealId] = useState<string>();
  useLayoutEffect(() => {
    if (
      !isDefined(revealId) ||
      !isNonEmptyString(objectMetadataId) ||
      revealId === lastRevealId
    ) {
      return;
    }
    setLastRevealId(revealId);
    if (navigationType === 'POP') {
      return;
    }

    const hiddenPaneAtom =
      splitViewHiddenPaneFamilyState.atomFamily(objectMetadataId);
    const hiddenPane = store.get(hiddenPaneAtom);
    const nextHiddenPane = getNextHiddenSplitViewPane({
      hiddenPane,
      pane: 'second',
      action: 'reveal',
    });
    if (nextHiddenPane !== hiddenPane) {
      store.set(hiddenPaneAtom, nextHiddenPane);
    }
  }, [store, navigationType, revealId, lastRevealId, objectMetadataId]);
  return null;
};
