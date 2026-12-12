import { useReducedMotion } from 'framer-motion';
import { useStore } from 'jotai';
import { useContext, useLayoutEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useTheme } from 'twenty-ui/theme';

import { NavigationMenuSectionIdContext } from '@/navigation-menu-item/common/contexts/NavigationMenuSectionIdContext';
import { navigationMenuSectionRenderedHeightFamilyState } from '@/navigation-menu-item/common/states/navigationMenuSectionRenderedHeightFamilyState';
import { animateNavigationMenuElementHeight } from '@/navigation-menu-item/common/utils/animateNavigationMenuElementHeight';

type NavigationMenuItemEntranceEffectProps = {
  containerElement: HTMLElement;
};

export const NavigationMenuItemEntranceEffect = ({
  containerElement,
}: NavigationMenuItemEntranceEffectProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const store = useStore();
  const sectionId = useContext(NavigationMenuSectionIdContext);
  const [hasEntered, setHasEntered] = useState(false);
  const duration = theme.animation.duration.normal;

  useLayoutEffect(() => {
    if (hasEntered) {
      return;
    }

    setHasEntered(true);

    const isSectionSwitchingMode =
      isDefined(sectionId) &&
      isDefined(
        store.get(
          navigationMenuSectionRenderedHeightFamilyState.atomFamily(sectionId),
        ),
      );
    const height = containerElement.getBoundingClientRect().height;

    if (shouldReduceMotion || isSectionSwitchingMode || height === 0) {
      return;
    }

    animateNavigationMenuElementHeight({
      element: containerElement,
      fromHeight: 0,
      toHeight: height,
      duration,
      shouldFadeIn: true,
    });
  }, [
    containerElement,
    duration,
    hasEntered,
    sectionId,
    shouldReduceMotion,
    store,
  ]);

  return null;
};
