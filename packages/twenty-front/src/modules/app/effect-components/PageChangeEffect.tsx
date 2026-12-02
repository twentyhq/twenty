import { useContinueAiChatPageInSidePanel } from '@/ai-chat/hooks/useContinueAiChatPageInSidePanel';
import { useReconcileSidePanelOnPageChange } from '@/app/hooks/useReconcileSidePanelOnPageChange';
import { updatePageLayoutsForPathname } from '@/app/routing/utils/updatePageLayoutsForPathname';
import { useOpenWorkspaceSetupChatInSidePanel } from '@/onboarding/hooks/useOpenWorkspaceSetupChatInSidePanel';
import { useRefreshShownInboxThreadList } from '@/inbox/hooks/useRefreshShownInboxThreadList';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { isAppEffectRedirectEnabledState } from '@/auth/states/isAppEffectRedirectEnabledState';
import { useReturnToPath } from '@/auth/hooks/useReturnToPath';
import { useIsOnAuthOrOnboardingPage } from '@/auth/hooks/useIsOnAuthOrOnboardingPage';
import { isLogConsoleFullScreenState } from '@/log-console/states/isLogConsoleFullScreenState';
import { SIDE_PANEL_PATH_SEARCH_PARAM } from '@/side-panel/routing/constants/SidePanelPathSearchParam';
import { isWorkspaceLocationAvailableOnSurface } from '@/app/routing/utils/isWorkspaceLocationAvailableOnSurface';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreCurrentViewTypeComponentState } from '@/context-store/states/contextStoreCurrentViewTypeComponentState';
import { ContextStoreViewType } from '@/context-store/types/ContextStoreViewType';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { useActiveRecordBoardCard } from '@/object-record/record-board/hooks/useActiveRecordBoardCard';
import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { useResetFocusStackToRecordIndex } from '@/object-record/record-index/hooks/useResetFocusStackToRecordIndex';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useActiveRecordTableRow } from '@/object-record/record-table/hooks/useActiveRecordTableRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { useOpenNewRecordTitleCell } from '@/object-record/record-title-cell/hooks/useOpenNewRecordTitleCell';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { getRecordIndexIdForMainContextStore } from '@/object-record/record-index/utils/getRecordIndexIdForMainContextStore';
import { PageFocusId } from '@/types/PageFocusId';
import { useResetFocusStackToFocusItem } from '@/ui/utilities/focus/hooks/useResetFocusStackToFocusItem';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useStore } from 'jotai';
import { useEffect, useState } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { AppBasePath, AppPath } from 'twenty-shared/types';
import { isDefined, isSafeInternalPath } from 'twenty-shared/utils';
import { usePageChangeEffectNavigateLocation } from '@/app/hooks/usePageChangeEffectNavigateLocation';
import { type SplitViewPanePage } from '@/app/routing/split-view/types/SplitViewPanePage';
import { parseSplitViewPagesFromWorkspacePathname } from '@/app/routing/split-view/utils/parseSplitViewPagesFromWorkspacePathname';
import { isMatchingLocation } from '~/utils/isMatchingLocation';

// TODO: break down into smaller functions and / or hooks
const getRecordIndexObjectNamePlural = (
  page: SplitViewPanePage | null | undefined,
) => (page?.type === 'list' ? page.objectNamePlural : undefined);

export const PageChangeEffect = () => {
  const store = useStore();
  const navigate = useNavigate();

  const [previousLocation, setPreviousLocation] = useState('');

  const location = useLocation();
  const workspaceRouteObjects = useWorkspaceRouteObjects();

  const sidePanelPathFromUrl = new URLSearchParams(location.search).get(
    SIDE_PANEL_PATH_SEARCH_PARAM,
  );

  const hasRoutedSidePanelTarget =
    isDefined(sidePanelPathFromUrl) &&
    isSafeInternalPath(sidePanelPathFromUrl) &&
    isWorkspaceLocationAvailableOnSurface(
      workspaceRouteObjects,
      'side-panel',
      sidePanelPathFromUrl,
    );

  const pageChangeEffectNavigateLocation =
    usePageChangeEffectNavigateLocation();

  const previousRecordPage =
    parseSplitViewPagesFromWorkspacePathname(previousLocation)?.first;
  const previousIndexObjectNamePlural =
    getRecordIndexObjectNamePlural(previousRecordPage);

  // TODO: make useResetRecordSelection accept an empty recordIndexId, then drop StandardObjectNamePlural.Person
  const objectNamePlural =
    previousIndexObjectNamePlural ?? StandardObjectNamePlural.Person;

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );

  const contextStoreCurrentViewType = useAtomComponentStateValue(
    contextStoreCurrentViewTypeComponentState,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );

  const recordIndexId = getRecordIndexIdForMainContextStore({
    objectNamePlural,
    viewId: contextStoreCurrentViewId,
    contextStoreInstanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
  });

  const { resetRecordSelection } = useResetRecordSelection(recordIndexId);
  const { unfocusRecordTableRow } = useFocusedRecordTableRow(recordIndexId);
  const { deactivateRecordTableRow } = useActiveRecordTableRow(recordIndexId);

  const { deactivateBoardCard } = useActiveRecordBoardCard(recordIndexId);
  const { unfocusBoardCard } = useFocusedRecordBoardCard(recordIndexId);

  const isAppEffectRedirectEnabled = useAtomStateValue(
    isAppEffectRedirectEnabledState,
  );

  const { reconcileSidePanelOnPageChange } =
    useReconcileSidePanelOnPageChange();
  const { continueAiChatPageInSidePanel } = useContinueAiChatPageInSidePanel();
  const { openWorkspaceSetupChatInSidePanel } =
    useOpenWorkspaceSetupChatInSidePanel();

  const { saveReturnToPath, getReturnToPath, clearReturnToPath } =
    useReturnToPath();

  const isOnAuthOrOnboardingPage = useIsOnAuthOrOnboardingPage();

  const { resetFocusStackToFocusItem } = useResetFocusStackToFocusItem();

  const { resetFocusStackToRecordIndex } = useResetFocusStackToRecordIndex();

  const { openNewRecordTitleCell } = useOpenNewRecordTitleCell();

  const { refreshShownInboxThreadList } = useRefreshShownInboxThreadList();

  useEffect(() => {
    if (!previousLocation || previousLocation !== location.pathname) {
      const isAskAiOpenedInSidePanel =
        !hasRoutedSidePanelTarget &&
        (continueAiChatPageInSidePanel({
          previousPathname: previousLocation,
          location,
        }) ||
          (isWorkspaceLocationAvailableOnSurface(
            workspaceRouteObjects,
            'main',
            location,
          ) &&
            openWorkspaceSetupChatInSidePanel(location)));

      if (!hasRoutedSidePanelTarget && !isAskAiOpenedInSidePanel) {
        reconcileSidePanelOnPageChange({
          previousPathname: previousLocation,
          pathname: location.pathname,
        });
      }

      setPreviousLocation(location.pathname);
      updatePageLayoutsForPathname({ store, pathname: location.pathname });
      store.set(isLogConsoleFullScreenState.atom, false);
    }
  }, [
    location,
    previousLocation,
    store,
    hasRoutedSidePanelTarget,
    reconcileSidePanelOnPageChange,
    continueAiChatPageInSidePanel,
    workspaceRouteObjects,
    openWorkspaceSetupChatInSidePanel,
  ]);

  useEffect(() => {
    if (
      isDefined(pageChangeEffectNavigateLocation) &&
      isAppEffectRedirectEnabled
    ) {
      if (
        pageChangeEffectNavigateLocation === AppPath.SignInUp &&
        !isOnAuthOrOnboardingPage
      ) {
        saveReturnToPath(
          `${window.location.pathname}${window.location.search}${window.location.hash}`,
        );
      }

      const consumedReturnToPath =
        getReturnToPath() === pageChangeEffectNavigateLocation;

      navigate(pageChangeEffectNavigateLocation);

      if (consumedReturnToPath) {
        clearReturnToPath();
      }
    }
  }, [
    navigate,
    pageChangeEffectNavigateLocation,
    isAppEffectRedirectEnabled,
    isOnAuthOrOnboardingPage,
    saveReturnToPath,
    getReturnToPath,
    clearReturnToPath,
    store,
  ]);

  useEffect(() => {
    if (location.pathname === previousLocation) {
      return;
    }

    const recordPages = parseSplitViewPagesFromWorkspacePathname(
      location.pathname,
    );
    const recordPage = recordPages?.first;
    const recordIndexObjectNamePlural =
      getRecordIndexObjectNamePlural(recordPage);
    const isLeavingRecordIndexPage =
      isDefined(previousIndexObjectNamePlural) &&
      previousIndexObjectNamePlural !== recordIndexObjectNamePlural;

    if (isLeavingRecordIndexPage) {
      resetRecordSelection();

      if (contextStoreCurrentViewType === ContextStoreViewType.Table) {
        unfocusRecordTableRow();
        deactivateRecordTableRow();
      }
      if (contextStoreCurrentViewType === ContextStoreViewType.Kanban) {
        deactivateBoardCard();
        unfocusBoardCard();
      }
    }

    switch (true) {
      case recordPage?.type === 'list' ||
        isMatchingLocation(location, AppPath.WorkflowIndexPage) ||
        isMatchingLocation(location, AppPath.AgentIndexPage): {
        resetFocusStackToRecordIndex({
          shouldKeepItemsAbovePage: store.get(isSidePanelOpenedState.atom),
        });
        break;
      }
      case recordPage?.type === 'record': {
        if (!store.get(isSidePanelOpenedState.atom)) {
          resetFocusStackToFocusItem({
            focusStackItem: {
              focusId: PageFocusId.RecordShowPage,
              componentInstance: {
                componentType: FocusComponentType.PAGE,
                componentInstanceId: PageFocusId.RecordShowPage,
              },
              globalHotkeysConfig: {
                enableGlobalHotkeysWithModifiers: true,
                enableGlobalHotkeysConflictingWithKeyboard: true,
              },
            },
          });
        }
        break;
      }
      case isMatchingLocation(location, AppPath.AiChatInbox): {
        const isEnteringInbox = !matchPath(
          AppPath.AiChatInbox,
          previousLocation,
        );

        if (!isEnteringInbox) {
          break;
        }

        refreshShownInboxThreadList();

        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.AiChatInbox,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.AiChatInbox,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: true,
              enableGlobalHotkeysConflictingWithKeyboard: true,
            },
          },
          shouldKeepItemsAbovePage: store.get(isSidePanelOpenedState.atom),
        });
        break;
      }
      case isMatchingLocation(location, AppPath.PageLayoutPage): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.PageLayoutPage,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.PageLayoutPage,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: true,
              enableGlobalHotkeysConflictingWithKeyboard: true,
            },
          },
        });
        break;
      }
      case isMatchingLocation(location, AppPath.SignInUp): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.SignInUp,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.SignInUp,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: false,
              enableGlobalHotkeysConflictingWithKeyboard: false,
            },
          },
        });
        break;
      }
      case isMatchingLocation(location, AppPath.Invite): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.InviteTeam,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.InviteTeam,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: false,
              enableGlobalHotkeysConflictingWithKeyboard: false,
            },
          },
        });
        break;
      }
      case isMatchingLocation(location, AppPath.CreateProfile): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.CreateProfile,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.CreateProfile,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: false,
              enableGlobalHotkeysConflictingWithKeyboard: false,
            },
          },
        });
        break;
      }
      case isMatchingLocation(location, AppPath.WorkspaceActivation): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.WorkspaceActivation,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.WorkspaceActivation,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: false,
              enableGlobalHotkeysConflictingWithKeyboard: false,
            },
          },
        });
        break;
      }
      case isMatchingLocation(location, AppPath.SyncEmails): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.SyncEmail,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.SyncEmail,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: false,
              enableGlobalHotkeysConflictingWithKeyboard: false,
            },
          },
        });
        break;
      }
      case isMatchingLocation(location, AppPath.InviteTeam): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.InviteTeam,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.InviteTeam,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: false,
              enableGlobalHotkeysConflictingWithKeyboard: false,
            },
          },
        });
        break;
      }
      case isMatchingLocation(location, AppPath.PlanRequired): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.PlanRequired,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.PlanRequired,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: false,
              enableGlobalHotkeysConflictingWithKeyboard: false,
            },
          },
        });
        break;
      }
      case location.pathname.startsWith(AppBasePath.Settings): {
        resetFocusStackToFocusItem({
          focusStackItem: {
            focusId: PageFocusId.Settings,
            componentInstance: {
              componentType: FocusComponentType.PAGE,
              componentInstanceId: PageFocusId.Settings,
            },
            globalHotkeysConfig: {
              enableGlobalHotkeysWithModifiers: false,
              enableGlobalHotkeysConflictingWithKeyboard: false,
            },
          },
        });
        break;
      }
    }

    if (
      !isDefined(recordPages) ||
      (recordPages.first.type === 'list' && !isDefined(recordPages.second))
    ) {
      return;
    }

    const pendingTitleCell = store.get(newRecordTitleCellToOpenState.atom);

    if (!isDefined(pendingTitleCell)) {
      return;
    }

    if (
      Object.values(recordPages).some(
        (page) =>
          page?.type === 'record' &&
          page.objectRecordId === pendingTitleCell.recordId,
      )
    ) {
      openNewRecordTitleCell(pendingTitleCell);
    }

    store.set(newRecordTitleCellToOpenState.atom, null);
  }, [
    location,
    previousLocation,
    previousIndexObjectNamePlural,
    contextStoreCurrentViewType,
    resetRecordSelection,
    unfocusRecordTableRow,
    deactivateRecordTableRow,
    deactivateBoardCard,
    unfocusBoardCard,
    resetFocusStackToRecordIndex,
    resetFocusStackToFocusItem,
    openNewRecordTitleCell,
    refreshShownInboxThreadList,
    store,
  ]);

  return <></>;
};
