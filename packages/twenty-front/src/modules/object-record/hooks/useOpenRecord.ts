import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { isNonEmptyString } from '@sniptt/guards';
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
import { useRevealSplitViewSecondPane } from '@/object-record/record-split-view/hooks/useRevealSplitViewSecondPane';
import { getRecordBesideListSplitViewPath } from '@/object-record/record-split-view/utils/getRecordBesideListSplitViewPath';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

type OpenRecordOptions = {
  openRecordIn: OpenRecordIn;
  recordId: string;
  parentView?: RecordShowParentView;
  listViewId?: string | null;
  isNewRecord?: boolean;
  resetSidePanelNavigationStack?: boolean;
};

export const useOpenRecord = (
  objectMetadataItem: EnrichedObjectMetadataItem,
) => {
  const store = useStore();
  const revealSecondPane = useRevealSplitViewSecondPane(objectMetadataItem.id);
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
      resetSidePanelNavigationStack = false,
    }: OpenRecordOptions) => {
      const setParentViewForInstance = (instanceId: string) => {
        if (isDefined(parentView)) {
          store.set(
            contextStoreRecordShowParentViewComponentState.atomFamily({
              instanceId,
            }),
            parentView,
          );
        }
      };

      if (openRecordIn === OpenRecordIn.SIDE_PANEL) {
        const panelInstanceId =
          openRecordInSidePanel({
            objectNameSingular: objectMetadataItem.nameSingular,
            recordId,
            isNewRecord,
            resetNavigationStack:
              !isInSidePanel && resetSidePanelNavigationStack,
          }) ?? MAIN_CONTEXT_STORE_INSTANCE_ID;
        setParentViewForInstance(panelInstanceId);
        return;
      }

      const { appNavigator, splitViewPane } = getCurrentNavigation();
      assertIsDefinedOrThrow(appNavigator);

      const opensInSplitView = openRecordIn === OpenRecordIn.SPLIT_VIEW;

      if (opensInSplitView && !isDefined(splitViewPane)) {
        const path = getRecordBesideListSplitViewPath({
          objectMetadataItem,
          objectRecordId: recordId,
          listSearch: isNonEmptyString(listViewId)
            ? new URLSearchParams({ viewId: listViewId }).toString()
            : '',
        });
        if (isDefined(path)) {
          revealSecondPane();
          appNavigator.push(
            path,
            getStateWithSplitViewHistoryState({
              splitViewHistoryState: { parentViews: { second: parentView } },
            }),
          );
          return;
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
      revealSecondPane,
    ],
  );
};
