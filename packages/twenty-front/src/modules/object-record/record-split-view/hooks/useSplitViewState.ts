import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { useRevealSplitViewSecondPane } from '@/object-record/record-split-view/hooks/useRevealSplitViewSecondPane';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { type SplitViewState } from '@/object-record/record-split-view/types/SplitViewState';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

export const useSplitViewState = (): SplitViewState | null => {
  const { pathname, search, hash, state: locationState } = useLocation();
  const paneLocations = useMemo(
    () => getSplitViewPaneLocations({ pathname, search, hash }),
    [pathname, search, hash],
  );
  const firstPaneRoute = isDefined(paneLocations)
    ? matchRecordPagePath(paneLocations.firstPaneLocation.pathname)
    : null;
  const firstPaneObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    firstPaneRoute?.type === 'record'
      ? {
          objectName: firstPaneRoute.objectNameSingular,
          objectNameType: 'singular',
        }
      : {
          objectName: firstPaneRoute?.objectNamePlural ?? '',
          objectNameType: 'plural',
        },
  );
  const firstPaneObjectMetadataId = firstPaneObjectMetadataItem?.id ?? '';
  const revealSecondPane = useRevealSplitViewSecondPane(
    firstPaneObjectMetadataId,
  );
  const [hiddenPane, setHiddenPane] = useAtomFamilyState(
    splitViewHiddenPaneFamilyState,
    firstPaneObjectMetadataId,
  );

  return useMemo<SplitViewState | null>(() => {
    if (!isDefined(paneLocations)) {
      return null;
    }

    return {
      paneLocations,
      splitViewHistoryState: getSplitViewHistoryState(locationState),
      hiddenPane,
      togglePane: (pane) =>
        setHiddenPane((currentPane) => (currentPane === pane ? null : pane)),
      revealSecondPane,
    };
  }, [
    paneLocations,
    locationState,
    hiddenPane,
    setHiddenPane,
    revealSecondPane,
  ]);
};
