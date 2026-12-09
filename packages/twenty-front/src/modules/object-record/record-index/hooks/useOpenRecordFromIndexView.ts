import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { buildRecordShowParentView } from '@/object-record/record-index/utils/buildRecordShowParentView';
import { shouldOpenRecordInSecondPane } from '@/object-record/record-index/utils/shouldOpenRecordInSecondPane';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { AppPath, OpenRecordIn, SidePanelPages } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useOpenRecordFromIndexView = () => {
  const { recordIndexId, objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();
  const currentViewIdState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );

  const navigate = useNavigateApp();
  const pane = useContext(PaneContext);
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const workspaceSurface = useWorkspaceSurface();

  const openRecordIn = useResolveOpenRecordIn(objectNameSingular);

  const contextStoreCurrentPageType = useAtomComponentStateCallbackState(
    contextStoreCurrentPageTypeComponentState,
  );

  const { closeSidePanelMenu } = useSidePanelMenu();

  const store = useStore();

  const openRecordFromIndexView = useCallback(
    ({ recordId }: { recordId: string }) => {
      const parentView = buildRecordShowParentView({
        store,
        recordIndexId,
        objectMetadataItem,
        currentViewId: store.get(currentViewIdState),
      });

      // Related lists read this from their own page's store, so set it on the destination.
      const setParentViewOn = (instanceId: string) =>
        store.set(
          contextStoreRecordShowParentViewComponentState.atomFamily({
            instanceId,
          }),
          parentView,
        );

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

      if (
        isDefined(pane) &&
        shouldOpenRecordInSecondPane({
          openRecordIn,
          isLayoutCustomizationModeEnabled: store.get(
            isLayoutCustomizationModeEnabledState.atom,
          ),
          panePosition: pane.panePosition,
          pageType: store.get(contextStoreCurrentPageType),
        })
      ) {
        pane.openInSecondPane({
          to: getAppPath(AppPath.RecordShowPage, {
            objectNameSingular,
            objectRecordId: recordId,
          }),
          options: { onDestinationPageInitialization: setParentViewOn },
        });

        return;
      }

      navigate(
        AppPath.RecordShowPage,
        { objectNameSingular, objectRecordId: recordId },
        undefined,
        { onDestinationPageInitialization: setParentViewOn },
      );
    },
    [
      currentViewIdState,
      objectMetadataItem,
      recordIndexId,
      objectNameSingular,
      navigate,
      pane,
      contextStoreCurrentPageType,
      openRecordInSidePanel,
      openRecordIn,
      closeSidePanelMenu,
      store,
      workspaceSurface.type,
    ],
  );

  return { openRecordFromIndexView };
};
