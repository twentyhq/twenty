import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { useRevealSplitViewSecondPane } from '@/object-record/record-split-view/hooks/useRevealSplitViewSecondPane';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

export const useSplitViewPaneVisibility = (
  firstPanePathname: string | undefined,
) => {
  const firstPaneRoute = isDefined(firstPanePathname)
    ? matchRecordPagePath(firstPanePathname)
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

  return useMemo(
    () => ({
      hiddenPane,
      togglePane: (pane: SplitViewPane) =>
        setHiddenPane((currentPane) => (currentPane === pane ? null : pane)),
      revealSecondPane,
    }),
    [hiddenPane, setHiddenPane, revealSecondPane],
  );
};
