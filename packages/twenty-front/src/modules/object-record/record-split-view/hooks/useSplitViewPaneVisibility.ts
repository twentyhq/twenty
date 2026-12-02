import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type RecordPage } from '@/object-record/types/RecordPage';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

export const useSplitViewPaneVisibility = (
  firstPaneRoute: RecordPage | undefined,
) => {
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
  const [hiddenPane, setHiddenPane] = useAtomFamilyState(
    splitViewHiddenPaneFamilyState,
    firstPaneObjectMetadataId,
  );

  return useMemo(
    () => ({
      hiddenPane,
      togglePane: (pane: SplitViewPane) =>
        setHiddenPane((currentPane) => (currentPane === pane ? null : pane)),
      revealSecondPane: isDefined(firstPaneObjectMetadataItem)
        ? () => {
            if (hiddenPane === 'second') {
              setHiddenPane(null);
            }
          }
        : undefined,
    }),
    [hiddenPane, setHiddenPane, firstPaneObjectMetadataItem],
  );
};
