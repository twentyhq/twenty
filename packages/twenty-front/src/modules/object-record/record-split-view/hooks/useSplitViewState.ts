import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { type SplitViewState } from '@/object-record/record-split-view/types/SplitViewState';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { getSplitViewPaneObjectName } from '@/object-record/record-split-view/utils/getSplitViewPaneObjectName';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

export const useSplitViewState = (): SplitViewState | null => {
  const { pathname, search, hash, state: locationState } = useLocation();
  const paneLocations = useMemo(
    () => getSplitViewPaneLocations({ pathname, search, hash }),
    [pathname, search, hash],
  );
  const firstPaneObjectName = isDefined(paneLocations)
    ? getSplitViewPaneObjectName(paneLocations.firstPaneLocation.pathname)
    : null;
  const firstPaneObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    firstPaneObjectName ?? { objectName: '', objectNameType: 'plural' },
  );
  const [hiddenPane, setHiddenPane] = useAtomFamilyState(
    splitViewHiddenPaneFamilyState,
    firstPaneObjectMetadataItem?.id ?? '',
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
      revealSecondPane: () => {
        if (hiddenPane === 'second') {
          setHiddenPane(null);
        }
      },
    };
  }, [paneLocations, locationState, hiddenPane, setHiddenPane]);
};
