import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { buildRecordShowParentViewInitialization } from '@/context-store/utils/buildRecordShowParentViewInitialization';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { buildRecordShowParentView } from '@/object-record/record-index/utils/buildRecordShowParentView';
import { shouldOpenIndexViewRecordInSidePanel } from '@/object-record/record-index/utils/shouldOpenIndexViewRecordInSidePanel';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';

export const useOpenRecordFromIndexView = () => {
  const { recordIndexId, objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();
  const currentViewIdState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );
  const currentPageTypeState = useAtomComponentStateCallbackState(
    contextStoreCurrentPageTypeComponentState,
  );

  const { openRecordShowPage } = useOpenRecordShowPage();
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const workspaceSurface = useWorkspaceSurface();

  const openRecordIn = useResolveOpenRecordIn(objectNameSingular);

  const { closeSidePanelMenu } = useSidePanelMenu();

  const store = useStore();

  const openRecordFromIndexView = useCallback(
    ({
      recordId,
      shouldOpenBesideCurrentPage = false,
    }: {
      recordId: string;
      shouldOpenBesideCurrentPage?: boolean;
    }) => {
      const parentView = buildRecordShowParentView({
        store,
        recordIndexId,
        objectMetadataItem,
        currentViewId: store.get(currentViewIdState),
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

      if (
        shouldOpenIndexViewRecordInSidePanel({
          openRecordIn,
          shouldOpenBesideCurrentPage,
          pageType: store.get(currentPageTypeState),
        })
      ) {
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
        shouldOpenBesideCurrentPage,
        onDestinationPageInitialization: setParentViewOn,
      });
    },
    [
      currentPageTypeState,
      currentViewIdState,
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
