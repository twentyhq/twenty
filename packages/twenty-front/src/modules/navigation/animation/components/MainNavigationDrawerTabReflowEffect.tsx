import { useReducedMotion } from 'framer-motion';
import { type RefObject, useLayoutEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useTheme } from 'twenty-ui/theme';

import { type NavigationDrawerTabPosition } from '@/navigation/animation/types/NavigationDrawerTabPosition';
import { animateNavigationDrawerTabReflow } from '@/navigation/animation/utils/animateNavigationDrawerTabReflow';
import { getNavigationDrawerTabCells } from '@/navigation/animation/utils/getNavigationDrawerTabCells';

type MainNavigationDrawerTabReflowEffectProps = {
  switcherRef: RefObject<HTMLDivElement | null>;
};

export const MainNavigationDrawerTabReflowEffect = ({
  switcherRef,
}: MainNavigationDrawerTabReflowEffectProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const [positionByTabKey] = useState(
    () => new Map<string, NavigationDrawerTabPosition>(),
  );
  const [measuredDrawer] = useState(() => ({ height: 0 }));
  const durationInMs = theme.animation.duration.normal * 1000;

  useLayoutEffect(() => {
    const switcher = switcherRef.current;

    if (!isDefined(switcher)) {
      return;
    }

    const previousPositionByTabKey = new Map(positionByTabKey);
    const tabCells = getNavigationDrawerTabCells(switcher);

    // Tabs pinned to the bottom follow the drawer height when the page scale or the window changes
    const drawerHeight = switcher.offsetParent?.clientHeight ?? 0;
    const hasDrawerHeightChanged = drawerHeight !== measuredDrawer.height;

    measuredDrawer.height = drawerHeight;
    positionByTabKey.clear();

    for (const { tabKey, element } of tabCells) {
      positionByTabKey.set(tabKey, {
        left: element.offsetLeft,
        top: element.offsetTop,
      });
    }

    const isTabDropSettling = tabCells.some(
      ({ isDragPlaceholder }) => isDragPlaceholder,
    );

    if (
      previousPositionByTabKey.size === 0 ||
      shouldReduceMotion ||
      isTabDropSettling ||
      hasDrawerHeightChanged
    ) {
      return;
    }

    animateNavigationDrawerTabReflow({
      tabCells,
      previousPositionByTabKey,
      durationInMs,
    });
  });

  return null;
};
