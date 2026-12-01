import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { useOpenRecordBesideList } from '@/object-record/record-split-view/hooks/useOpenRecordBesideList';
import { isRecordOpenedInSplitView } from '@/object-record/record-split-view/utils/isRecordOpenedInSplitView';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { AppPath, OpenRecordIn, SidePanelPages } from 'twenty-shared/types';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useOpenRecordFromIndexView = () => {
  const { recordIndexId, objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();

  const navigate = useNavigateApp();
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const workspaceSurface = useWorkspaceSurface();

  const openRecordIn = useResolveOpenRecordIn(objectNameSingular);
  const { openRecordBesideList } = useOpenRecordBesideList();

  const currentRecordFilters = useAtomComponentStateCallbackState(
    currentRecordFiltersComponentState,
    recordIndexId,
  );

  const currentRecordSorts = useAtomComponentStateCallbackState(
    currentRecordSortsComponentState,
    recordIndexId,
  );

  const currentRecordFilterGroups = useAtomComponentStateCallbackState(
    currentRecordFilterGroupsComponentState,
    recordIndexId,
  );

  const contextStoreCurrentObjectMetadataItemId =
    useAtomComponentStateCallbackState(
      contextStoreCurrentObjectMetadataItemIdComponentState,
    );

  const contextStoreCurrentViewId = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );

  const { closeSidePanelMenu } = useSidePanelMenu();

  const store = useStore();

  const openRecordFromIndexView = useCallback(
    ({ recordId }: { recordId: string }) => {
      const parentViewFilters = store.get(currentRecordFilters);

      const parentViewSorts = store.get(currentRecordSorts);

      const parentViewFilterGroups = store.get(currentRecordFilterGroups);

      const parentView = {
        parentViewComponentId: recordIndexId,
        parentViewObjectNameSingular: objectNameSingular,
        parentViewFilterGroups,
        parentViewFilters,
        parentViewSorts,
      };

      // Related lists read this from their own surface's store, so set it on the destination.
      const setParentViewOn = (instanceId: string) =>
        store.set(
          contextStoreRecordShowParentViewComponentState.atomFamily({
            instanceId,
          }),
          parentView,
        );

      if (workspaceSurface.type === 'side-panel') {
        const destinationSurfaceInstanceId = openRecordInSidePanel({
          recordId,
          objectNameSingular,
          resetNavigationStack: false,
        });

        setParentViewOn(
          destinationSurfaceInstanceId ?? MAIN_CONTEXT_STORE_INSTANCE_ID,
        );

        return;
      }

      if (openRecordIn === OpenRecordIn.SIDE_PANEL) {
        const sidePanelPageInstanceId = openRecordInSidePanel({
          recordId,
          objectNameSingular,
          resetNavigationStack: true,
        });

        setParentViewOn(
          sidePanelPageInstanceId ?? MAIN_CONTEXT_STORE_INSTANCE_ID,
        );

        return;
      }

      setParentViewOn(MAIN_CONTEXT_STORE_INSTANCE_ID);

      const isSidePanelAiChat =
        store.get(sidePanelPageInfoSelector.atom).page === SidePanelPages.AskAI;

      if (!isSidePanelAiChat) {
        closeSidePanelMenu();
      }

      const isContextStoreViewOfThisObject =
        store.get(contextStoreCurrentObjectMetadataItemId) ===
        objectMetadataItem.id;
      const viewQueryParams = {
        viewId: isContextStoreViewOfThisObject
          ? store.get(contextStoreCurrentViewId)
          : undefined,
      };

      if (
        isRecordOpenedInSplitView({
          openRecordIn,
          workspaceSurfaceType: workspaceSurface.type,
        })
      ) {
        const recordPane = openRecordBesideList({
          objectMetadataItem,
          recordId,
          listViewId: viewQueryParams.viewId,
        });

        if (recordPane === 'second') {
          setParentViewOn(SPLIT_VIEW_SECOND_PANE_INSTANCE_ID);
        }

        return;
      }

      navigate(
        AppPath.RecordShowPage,
        {
          objectNameSingular,
          objectRecordId: recordId,
        },
        viewQueryParams,
      );
    },
    [
      currentRecordFilters,
      currentRecordSorts,
      currentRecordFilterGroups,
      contextStoreCurrentObjectMetadataItemId,
      contextStoreCurrentViewId,
      recordIndexId,
      objectNameSingular,
      objectMetadataItem,
      navigate,
      openRecordInSidePanel,
      openRecordIn,
      openRecordBesideList,
      closeSidePanelMenu,
      store,
      workspaceSurface.type,
    ],
  );

  return { openRecordFromIndexView };
};
