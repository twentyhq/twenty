import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreIsSingleViewComponentState } from '@/context-store/states/contextStoreIsSingleViewComponentState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { buildRecordShowParentViewInitialization } from '@/context-store/utils/buildRecordShowParentViewInitialization';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { buildRecordShowParentView } from '@/object-record/record-index/utils/buildRecordShowParentView';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { OpenRecordIn, SidePanelPages } from 'twenty-shared/types';

export const useOpenRecordFromIndexView = () => {
  const { recordIndexId, objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();
  const currentViewIdState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );
  const isSingleViewState = useAtomComponentStateCallbackState(
    contextStoreIsSingleViewComponentState,
  );

  const { openRecordShowPage } = useOpenRecordShowPage();
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const workspaceSurface = useWorkspaceSurface();

  const openRecordIn = useResolveOpenRecordIn(objectNameSingular);

  const { closeSidePanelMenu } = useSidePanelMenu();

  const store = useStore();

  const openRecordFromIndexView = useCallback(
    ({ recordId }: { recordId: string }) => {
      const parentView = buildRecordShowParentView({
        store,
        recordIndexId,
        objectMetadataItem,
        currentViewId: store.get(currentViewIdState),
        isSingleView: store.get(isSingleViewState),
      });

      // Related lists read this from their own page's store, so set it on the destination.
      const setParentViewOn = buildRecordShowParentViewInitialization({
        store,
        parentView,
      });

      if (workspaceSurface.type === 'side-panel') {
        openRecordInSidePanel({
          recordId,
          objectNameSingular,
          resetNavigationStack: false,
          onDestinationPageInitialization: setParentViewOn,
        });

        return;
      }

      if (openRecordIn === OpenRecordIn.SIDE_PANEL) {
        openRecordInSidePanel({
          recordId,
          objectNameSingular,
          resetNavigationStack: true,
          onDestinationPageInitialization: setParentViewOn,
        });

        return;
      }

      const isSidePanelAiChat =
        store.get(sidePanelPageInfoSelector.atom).page === SidePanelPages.AskAI;

      if (!isSidePanelAiChat) {
        closeSidePanelMenu();
      }

      openRecordShowPage({
        objectNameSingular,
        recordId,
        openRecordIn,
        onDestinationPageInitialization: setParentViewOn,
      });
    },
    [
      currentViewIdState,
      isSingleViewState,
      objectMetadataItem,
      recordIndexId,
      objectNameSingular,
      openRecordShowPage,
      openRecordInSidePanel,
      openRecordIn,
      closeSidePanelMenu,
      store,
      workspaceSurface.type,
    ],
  );

  return { openRecordFromIndexView };
};
