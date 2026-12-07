import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { getPageLayoutTabListInitialActiveTabId } from '@/page-layout/utils/getPageLayoutTabListInitialActiveTabId';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { type TabListProps } from '@/ui/layout/tab-list/types/TabListProps';
import { parseTabRouteHash } from '@/ui/layout/tab-list/utils/parseTabRouteHash';
import { useIsMobile } from 'twenty-ui/utilities';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useStore } from 'jotai';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

type PageLayoutTabListEffectProps = Pick<
  TabListProps,
  'componentInstanceId' | 'onChangeTab'
> & {
  tabs: PageLayoutTab[];
  isInEditMode: boolean;
  defaultTabToFocusOnMobileAndSidePanelId?: string;
};

export const PageLayoutTabListEffect = ({
  tabs,
  isInEditMode,
  onChangeTab,
  componentInstanceId,
  defaultTabToFocusOnMobileAndSidePanelId,
}: PageLayoutTabListEffectProps) => {
  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    componentInstanceId,
  );

  const store = useStore();
  const isMobile = useIsMobile();
  const workspaceSurface = useWorkspaceSurface();
  const isInSidePanel = workspaceSurface.type === 'side-panel';
  const { hash, search, state } = useLocation();
  const navigate = useNavigate();

  const initialActiveTabId = getPageLayoutTabListInitialActiveTabId({
    activeTabId,
    tabs,
    defaultTabToFocusOnMobileAndSidePanelId,
    isMobile,
    isInSidePanel,
  });

  const shouldSyncWithUrl = !isInEditMode && workspaceSurface.ownsRouteLocation;
  const { tabId: routeTabId } = parseTabRouteHash(hash);
  const nextActiveTabId =
    shouldSyncWithUrl && tabs.some((tab) => tab.id === routeTabId)
      ? routeTabId
      : initialActiveTabId;
  // Re-sync when the active tab stops being one of the tabs, not on every change: a tab
  // click sets it before the route hash catches up, and syncing then would snap back.
  const isActiveTabInTabs = tabs.some((tab) => tab.id === activeTabId);

  useEffect(() => {
    const activeTabIdAtom = activeTabIdComponentState.atomFamily({
      instanceId: componentInstanceId,
    });

    if (store.get(activeTabIdAtom) === nextActiveTabId) {
      return;
    }

    store.set(activeTabIdAtom, nextActiveTabId);
    onChangeTab?.(nextActiveTabId ?? '');
  }, [
    componentInstanceId,
    isActiveTabInTabs,
    nextActiveTabId,
    onChangeTab,
    store,
  ]);

  useEffect(() => {
    // Cancelling customization can re-pin the active tab; replace its stale hash
    // without overwriting another deep link or the main URL from a panel.
    if (
      shouldSyncWithUrl &&
      isDefined(activeTabId) &&
      isDefined(initialActiveTabId) &&
      activeTabId !== initialActiveTabId &&
      hash === `#${activeTabId}`
    ) {
      navigate(
        { hash: `#${initialActiveTabId}`, search },
        { replace: true, state },
      );
    }
  }, [
    activeTabId,
    hash,
    initialActiveTabId,
    navigate,
    search,
    state,
    shouldSyncWithUrl,
  ]);

  return null;
};
