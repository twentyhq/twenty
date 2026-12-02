import { isNonEmptyString } from '@sniptt/guards';
import { atom, useAtomValue, useStore } from 'jotai';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPanePage } from '@/app/routing/split-view/types/SplitViewPanePage';
import { getNextHiddenSplitViewPane } from '@/object-record/record-split-view/utils/getNextHiddenSplitViewPane';

const UNAVAILABLE_ATOM = atom(() => null);

const getFirstPaneObjectMetadataAtom = (
  route: SplitViewPanePage | undefined,
) => {
  if (!isDefined(route)) {
    return UNAVAILABLE_ATOM;
  }
  if (route.type === 'list') {
    return objectMetadataItemFamilySelector.selectorFamily({
      objectName: route.objectNamePlural,
      objectNameType: 'plural',
    });
  }
  return objectMetadataItemFamilySelector.selectorFamily({
    objectName: route.objectNameSingular,
    objectNameType: 'singular',
  });
};

export const useSplitViewPaneVisibility = (
  firstPaneRoute: SplitViewPanePage | undefined,
) => {
  const store = useStore();
  const firstPaneObjectMetadataItem = useAtomValue(
    getFirstPaneObjectMetadataAtom(firstPaneRoute),
  );
  const objectMetadataId = firstPaneObjectMetadataItem?.id;
  const hiddenPaneAtom = isNonEmptyString(objectMetadataId)
    ? splitViewHiddenPaneFamilyState.atomFamily(objectMetadataId)
    : undefined;
  const hiddenPane = useAtomValue(hiddenPaneAtom ?? UNAVAILABLE_ATOM);

  return useMemo(
    () => ({
      objectMetadataId,
      hiddenPane,
      togglePane: isDefined(hiddenPaneAtom)
        ? (pane: SplitViewPane) =>
            store.set(hiddenPaneAtom, (currentPane) =>
              getNextHiddenSplitViewPane({
                hiddenPane: currentPane,
                pane,
                action: 'toggle',
              }),
            )
        : undefined,
    }),
    [objectMetadataId, hiddenPane, hiddenPaneAtom, store],
  );
};
