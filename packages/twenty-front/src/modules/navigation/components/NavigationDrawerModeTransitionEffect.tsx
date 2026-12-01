import { useLingui } from '@lingui/react';
import { useReducedMotion } from 'framer-motion';
import { type RefObject, useLayoutEffect, useState } from 'react';
import { getLocaleTextDirection } from 'twenty-shared/translations';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_DRAWER_MODE_TRANSITION } from '@/navigation/constants/NavigationDrawerModeTransition';
import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { type NavigationDrawerModeTransitionDirection } from '@/navigation/types/NavigationDrawerModeTransitionDirection';
import { getNavigationDrawerModeTransitionDirection } from '@/navigation/utils/getNavigationDrawerModeTransitionDirection';
import { getNavigationDrawerTransitionPosition } from '@/navigation/utils/getNavigationDrawerTransitionPosition';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { currentNavigationMenuTabIdState } from '@/navigation-menu-item/common/states/currentNavigationMenuTabIdState';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';

type NavigationDrawerModeTransitionEffectProps = {
  containerRef: RefObject<HTMLDivElement | null>;
};

export const NavigationDrawerModeTransitionEffect = ({
  containerRef,
}: NavigationDrawerModeTransitionEffectProps) => {
  const activeNavigationDrawerTab = useActiveNavigationDrawerTab();
  const currentNavigationMenuTabId = useAtomStateValue(
    currentNavigationMenuTabIdState,
  );
  const navigationMenuTabs = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.TAB,
    containerId: null,
  });
  const { i18n } = useLingui();
  const shouldReduceMotion = useReducedMotion();

  const navigationMenuTabIds = navigationMenuTabs.map((tab) => tab.id);
  const activeTab = {
    activeNavigationDrawerTab,
    activeNavigationMenuTabId: currentNavigationMenuTabId,
  };

  const [previousTab, setPreviousTab] = useState(activeTab);
  const [modeTransition, setModeTransition] = useState<{
    direction: NavigationDrawerModeTransitionDirection;
  } | null>(null);

  if (
    activeNavigationDrawerTab !== previousTab.activeNavigationDrawerTab ||
    currentNavigationMenuTabId !== previousTab.activeNavigationMenuTabId
  ) {
    setPreviousTab(activeTab);
    setModeTransition(
      shouldReduceMotion
        ? null
        : {
            direction: getNavigationDrawerModeTransitionDirection({
              previousPosition: getNavigationDrawerTransitionPosition({
                ...previousTab,
                navigationMenuTabIds,
              }),
              nextPosition: getNavigationDrawerTransitionPosition({
                ...activeTab,
                navigationMenuTabIds,
              }),
              textDirection: getLocaleTextDirection(i18n.locale),
            }),
          },
    );
  }

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!isDefined(modeTransition) || !isDefined(container)) {
      return;
    }

    const { durationInMs, easing, offsetInPx } =
      NAVIGATION_DRAWER_MODE_TRANSITION;

    const animation = container.animate(
      [
        {
          opacity: 0,
          transform: `translateX(${modeTransition.direction * offsetInPx}px)`,
        },
        { opacity: 1, transform: 'translateX(0)' },
      ],
      { duration: durationInMs, easing },
    );

    animation.pause();
    const animationFrameId = requestAnimationFrame(() => animation.play());

    return () => {
      cancelAnimationFrame(animationFrameId);
      animation.cancel();
    };
  }, [containerRef, modeTransition]);

  return null;
};
