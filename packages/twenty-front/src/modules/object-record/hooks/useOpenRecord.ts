import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { AppPath, OpenRecordIn } from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  getAppPath,
  isDefined,
} from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { v4 } from 'uuid';
import { buildSplitViewPathWithListFirstAndRecordSecond } from '@/object-record/record-split-view/utils/buildSplitViewPathWithListFirstAndRecordSecond';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

type OpenRecordOptions = {
  openRecordIn: OpenRecordIn;
  recordId: string;
  parentView?: RecordShowParentView;
  listViewId?: string | null;
  isNewRecord?: boolean;
  shouldResetSidePanelNavigationStack?: boolean;
};

export const useOpenRecord = (
  objectMetadataItem: EnrichedObjectMetadataItem,
) => {
  const store = useStore();
  const currentAppNavigator = useContext(AppNavigatorContext);
  const currentSplitViewPane = useContext(SplitViewPaneContext);
  const getCurrentNavigation = useStableCallback(() => ({
    appNavigator: currentAppNavigator,
    splitViewPane: currentSplitViewPane,
  }));
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();

  return useCallback(
    ({
      openRecordIn,
      recordId,
      parentView,
      listViewId,
      isNewRecord,
      shouldResetSidePanelNavigationStack = false,
    }: OpenRecordOptions) => {
      const setParentViewForInstance = (instanceId: string) => {
        store.set(
          contextStoreRecordShowParentViewComponentState.atomFamily({
            instanceId,
          }),
          parentView,
        );
      };

      if (openRecordIn === OpenRecordIn.SIDE_PANEL) {
        const recordContextStoreInstanceId = openRecordInSidePanel({
          objectNameSingular: objectMetadataItem.nameSingular,
          recordId,
          isNewRecord,
          resetNavigationStack:
            !isInSidePanel && shouldResetSidePanelNavigationStack,
        });

        if (isDefined(recordContextStoreInstanceId)) {
          setParentViewForInstance(recordContextStoreInstanceId);
        }

        return;
      }

      const { appNavigator, splitViewPane } = getCurrentNavigation();
      assertIsDefinedOrThrow(appNavigator);

      const shouldOpenInSplitView = openRecordIn === OpenRecordIn.SPLIT_VIEW;

      let newSplitPath: string | null = null;
      if (shouldOpenInSplitView && !isDefined(splitViewPane)) {
        newSplitPath = buildSplitViewPathWithListFirstAndRecordSecond({
          objectMetadataItem,
          objectRecordId: recordId,
          listViewId,
        });
      }

      if (isDefined(newSplitPath)) {
        appNavigator.push(
          newSplitPath,
          getStateWithSplitViewHistoryState({
            splitViewHistoryState: {
              parentViews: { second: parentView },
              secondPaneRevealId: v4(),
            },
          }),
        );
        return;
      }

      const path = getAppPath(
        AppPath.RecordShowPage,
        {
          objectNameSingular: objectMetadataItem.nameSingular,
          objectRecordId: recordId,
        },
        shouldOpenInSplitView ? undefined : { viewId: listViewId },
      );
      if (isDefined(splitViewPane)) {
        splitViewPane.navigate({ path, parentView });
        return;
      }

      appNavigator.push(path);
      setParentViewForInstance(MAIN_CONTEXT_STORE_INSTANCE_ID);
    },
    [
      getCurrentNavigation,
      store,
      isInSidePanel,
      objectMetadataItem,
      openRecordInSidePanel,
    ],
  );
};
