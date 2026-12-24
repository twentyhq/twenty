import { AI_CHAT_INPUT_ID } from '@/ai-chat/composer/constants/AiChatInputId';
import { useContinueAiChatPageInSidePanel } from '@/ai-chat/hooks/useContinueAiChatPageInSidePanel';
import { useExecuteTasksOnAnyLocationChange } from '@/app/hooks/useExecuteTasksOnAnyLocationChange';
import { useOpenWorkspaceSetupChatInSidePanel } from '@/onboarding/hooks/useOpenWorkspaceSetupChatInSidePanel';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { isAppEffectRedirectEnabledState } from '@/auth/states/isAppEffectRedirectEnabledState';
import { useReturnToPath } from '@/auth/hooks/useReturnToPath';
import { useIsOnAuthOrOnboardingPage } from '@/auth/hooks/useIsOnAuthOrOnboardingPage';
import { isLogConsoleFullScreenState } from '@/log-console/states/isLogConsoleFullScreenState';
import { useSidePanelHistory } from '@/side-panel/hooks/useSidePanelHistory';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { SIDE_PANEL_PATH_SEARCH_PARAM } from '@/side-panel/routing/constants/SidePanelPathSearchParam';
import { isWorkspaceLocationAvailableOnSurface } from '@/app/routing/utils/isWorkspaceLocationAvailableOnSurface';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { useResetFocusStackToRecordIndex } from '@/object-record/record-index/hooks/useResetFocusStackToRecordIndex';
import { PageFocusId } from '@/types/PageFocusId';
import { useResetFocusStackToFocusItem } from '@/ui/utilities/focus/hooks/useResetFocusStackToFocusItem';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { focusedPanePageIdSelector } from '@/pane-page/states/selectors/focusedPanePageIdSelector';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';
import { useStore } from 'jotai';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppBasePath, AppPath, SidePanelPages } from 'twenty-shared/types';
import { isDefined, isSafeInternalPath } from 'twenty-shared/utils';
import { usePageChangeEffectNavigateLocation } from '@/app/hooks/usePageChangeEffectNavigateLocation';
import { getPageLayoutIdForLocation } from '@/app/utils/getPageLayoutIdForLocation';
import { isEditedDashboardShownAtPathname } from '@/app/utils/isEditedDashboardShownAtPathname';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

// TODO: break down into smaller functions and / or hooks
export const PageChangeEffect = () => {
  const store = useStore();
  const navigate = useNavigate();

  const [previousLocation, setPreviousLocation] = useState('');
  const [previousFocusedPanePathname, setPreviousFocusedPanePathname] =
    useState('');

  const location = useLocation();
  const workspaceRouteObjects = useWorkspaceRouteObjects();

  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);
  const focusedPanePageId = useAtomStateValue(focusedPanePageIdSelector);
  const [previousFocusedPanePageId, setPreviousFocusedPanePageId] =
    useState(focusedPanePageId);
  const focusedPanePathname = getPaneLocation({
    location,
    panePosition: focusedPanePosition,
  }).pathname;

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

  const { executeTasksOnAnyLocationChange } =
    useExecuteTasksOnAnyLocationChange();

  const isAppEffectRedirectEnabled = useAtomStateValue(
    isAppEffectRedirectEnabledState,
  );

  const { closeSidePanelMenu } = useSidePanelMenu();
  const { continueAiChatPageInSidePanel } = useContinueAiChatPageInSidePanel();
  const { openWorkspaceSetupChatInSidePanel } =
    useOpenWorkspaceSetupChatInSidePanel();
  const { removePageFromSidePanelHistory } = useSidePanelHistory();

  const { saveReturnToPath, getReturnToPath, clearReturnToPath } =
    useReturnToPath();

  const isOnAuthOrOnboardingPage = useIsOnAuthOrOnboardingPage();

  const { resetFocusStackToFocusItem } = useResetFocusStackToFocusItem();

  const { resetFocusStackToRecordIndex } = useResetFocusStackToRecordIndex();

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
        const currentPage = store.get(sidePanelPageInfoSelector.atom).page;
        const shouldKeepSidePanelOpen =
          currentPage === SidePanelPages.AskAI ||
          currentPage === SidePanelPages.RoutedPage;

        if (!shouldKeepSidePanelOpen) {
          closeSidePanelMenu();
        } else {
          // Leaving a page ends the layout edit it hosted, so its page layout
          // pages must not be reachable again through the panel history
          store
            .get(sidePanelNavigationStackState.atom)
            .filter((navigationItem) =>
              isDefined(navigationItem.pageLayoutSidePanelTarget),
            )
            .forEach(({ pageId }) => removePageFromSidePanelHistory(pageId));
        }
      }

      setPreviousLocation(location.pathname);
      executeTasksOnAnyLocationChange(location);
      store.set(isLogConsoleFullScreenState.atom, false);
    }
  }, [
    location,
    previousLocation,
    executeTasksOnAnyLocationChange,
    store,
    hasRoutedSidePanelTarget,
    closeSidePanelMenu,
    removePageFromSidePanelHistory,
    continueAiChatPageInSidePanel,
    workspaceRouteObjects,
    openWorkspaceSetupChatInSidePanel,
  ]);

  useEffect(() => {
    // A dashboard edit keeps its layout current until its page is left
    if (
      isEditedDashboardShownAtPathname({ pathname: location.pathname, store })
    ) {
      return;
    }

    store.set(
      currentPageLayoutIdState.atom,
      getPageLayoutIdForLocation({
        location: { pathname: focusedPanePathname },
        store,
      }),
    );
  }, [location.pathname, focusedPanePathname, store]);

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
    if (
      focusedPanePathname === previousFocusedPanePathname &&
      focusedPanePageId === previousFocusedPanePageId
    ) {
      return;
    }

    setPreviousFocusedPanePathname(focusedPanePathname);
    setPreviousFocusedPanePageId(focusedPanePageId);

    const hasOnlyFocusedPaneChanged = location.pathname === previousLocation;

    // Browser back or forward changes the page without blurring the composer
    const isTypingInSidePanelChat =
      store.get(isSidePanelOpenedState.atom) &&
      store
        .get(focusStackState.atom)
        .some(({ focusId }) => focusId === AI_CHAT_INPUT_ID);

    switch (true) {
      case isMatchingPathname(focusedPanePathname, AppPath.RecordIndexPage) ||
        isMatchingPathname(focusedPanePathname, AppPath.WorkflowIndexPage) ||
        isMatchingPathname(focusedPanePathname, AppPath.AgentIndexPage): {
        resetFocusStackToRecordIndex({
          shouldKeepItemsAbovePage:
            hasOnlyFocusedPaneChanged || isTypingInSidePanelChat,
        });
        break;
      }
      case isMatchingPathname(focusedPanePathname, AppPath.RecordShowPage): {
        const isSidePanelOpen = store.get(isSidePanelOpenedState.atom);

        if (!isSidePanelOpen) {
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
            shouldKeepItemsAbovePage: hasOnlyFocusedPaneChanged,
          });
        }
        break;
      }
      case isMatchingPathname(focusedPanePathname, AppPath.AiChatInbox): {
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
          shouldKeepItemsAbovePage:
            hasOnlyFocusedPaneChanged || store.get(isSidePanelOpenedState.atom),
        });
        break;
      }
      case isMatchingPathname(focusedPanePathname, AppPath.PageLayoutPage): {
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
          shouldKeepItemsAbovePage: isTypingInSidePanelChat,
        });
        break;
      }
      case isMatchingPathname(focusedPanePathname, AppPath.SignInUp): {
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
      case isMatchingPathname(focusedPanePathname, AppPath.Invite): {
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
      case isMatchingPathname(focusedPanePathname, AppPath.CreateProfile): {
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
      case isMatchingPathname(
        focusedPanePathname,
        AppPath.WorkspaceActivation,
      ): {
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
      case isMatchingPathname(focusedPanePathname, AppPath.SyncEmails): {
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
      case isMatchingPathname(focusedPanePathname, AppPath.InviteTeam): {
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
      case isMatchingPathname(focusedPanePathname, AppPath.PlanRequired): {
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
      case focusedPanePathname.startsWith(AppBasePath.Settings): {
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
  }, [
    location.pathname,
    previousLocation,
    focusedPanePathname,
    previousFocusedPanePathname,
    focusedPanePageId,
    previousFocusedPanePageId,
    resetFocusStackToRecordIndex,
    resetFocusStackToFocusItem,
    store,
  ]);

  return <></>;
};
