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
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';

type NavigationDrawerModeTransitionEffectProps = {
  containerRef: RefObject<HTMLDivElement | null>;
};

export const NavigationDrawerModeTransitionEffect = ({
  containerRef,
}: NavigationDrawerModeTransitionEffectProps) => {
  const activeNavigationDrawerTab = useActiveNavigationDrawerTab();
  const activeNavigationMenuTabId = useActiveNavigationMenuTab()?.id ?? null;
  const navigationMenuTabs = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.TAB,
    containerId: null,
  });
  const { i18n } = useLingui();
  const shouldReduceMotion = useReducedMotion();

  const activeTabKey = `${activeNavigationDrawerTab}:${activeNavigationMenuTabId}`;
  const activeTabPosition = getNavigationDrawerTransitionPosition({
    activeNavigationDrawerTab,
    activeNavigationMenuTabId,
    navigationMenuTabIds: navigationMenuTabs.map((tab) => tab.id),
  });

  const [previousTab, setPreviousTab] = useState({
    key: activeTabKey,
    position: activeTabPosition,
  });
  const [modeTransition, setModeTransition] = useState<{
    direction: NavigationDrawerModeTransitionDirection;
  } | null>(null);

  if (activeTabKey !== previousTab.key) {
    setPreviousTab({ key: activeTabKey, position: activeTabPosition });
    setModeTransition(
      shouldReduceMotion
        ? null
        : {
            direction: getNavigationDrawerModeTransitionDirection({
              previousPosition: previousTab.position,
              nextPosition: activeTabPosition,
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
