import { useCallback, useContext } from 'react';
import { AppPath, OpenRecordIn } from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  getAppPath,
  isDefined,
} from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useRecordOpeningDestination } from '@/object-record/hooks/useRecordOpeningDestination';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { useRevealSplitViewSecondPane } from '@/object-record/record-split-view/hooks/useRevealSplitViewSecondPane';
import { getRecordBesideListSplitViewPath } from '@/object-record/record-split-view/utils/getRecordBesideListSplitViewPath';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';

type OpenRecordOptions = {
  recordId: string;
  listViewId?: string | null;
  isNewRecord?: boolean;
  resetSidePanelNavigationStack?: boolean;
};

export const useOpenRecord = (
  objectMetadataItem: EnrichedObjectMetadataItem,
) => {
  const revealSecondPane = useRevealSplitViewSecondPane(objectMetadataItem.id);
  const appNavigator = useContext(AppNavigatorContext);
  const splitViewPane = useContext(SplitViewPaneContext);
  const { openRecordIn, isInSidePanel } = useRecordOpeningDestination(
    objectMetadataItem.nameSingular,
  );
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const opensInSidePanel = openRecordIn === OpenRecordIn.SIDE_PANEL;

  const openRecord = useCallback(
    ({
      recordId,
      listViewId,
      isNewRecord,
      resetSidePanelNavigationStack = false,
    }: OpenRecordOptions) => {
      if (opensInSidePanel) {
        return (
          openRecordInSidePanel({
            objectNameSingular: objectMetadataItem.nameSingular,
            recordId,
            isNewRecord,
            resetNavigationStack:
              !isInSidePanel && resetSidePanelNavigationStack,
          }) ?? MAIN_CONTEXT_STORE_INSTANCE_ID
        );
      }

      assertIsDefinedOrThrow(appNavigator);

      const opensInSplitView = openRecordIn === OpenRecordIn.SPLIT_VIEW;

      if (opensInSplitView && !isDefined(splitViewPane)) {
        const path = getRecordBesideListSplitViewPath({
          objectMetadataItem,
          objectRecordId: recordId,
          listViewId,
        });
        if (isDefined(path)) {
          revealSecondPane();
          appNavigator.push(path);

          return SPLIT_VIEW_SECOND_PANE_INSTANCE_ID;
        }
      }

      const path = getAppPath(
        AppPath.RecordShowPage,
        {
          objectNameSingular: objectMetadataItem.nameSingular,
          objectRecordId: recordId,
        },
        opensInSplitView ? undefined : { viewId: listViewId },
      );
      if (isDefined(splitViewPane)) {
        return splitViewPane.navigate({ path }) === 'second'
          ? SPLIT_VIEW_SECOND_PANE_INSTANCE_ID
          : MAIN_CONTEXT_STORE_INSTANCE_ID;
      }

      appNavigator.push(path);
      return MAIN_CONTEXT_STORE_INSTANCE_ID;
    },
    [
      appNavigator,
      isInSidePanel,
      objectMetadataItem,
      openRecordIn,
      openRecordInSidePanel,
      opensInSidePanel,
      splitViewPane,
      revealSecondPane,
    ],
  );

  return { openRecord, opensInSidePanel };
};
