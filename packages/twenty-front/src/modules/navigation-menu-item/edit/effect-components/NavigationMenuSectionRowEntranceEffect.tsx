import { useReducedMotion } from 'framer-motion';
import { useStore } from 'jotai';
import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useTheme } from 'twenty-ui/theme';

import { navigationMenuSectionRenderedHeightFamilyState } from '@/navigation-menu-item/common/states/navigationMenuSectionRenderedHeightFamilyState';
import { animateNavigationMenuSectionHeight } from '@/navigation-menu-item/common/utils/animateNavigationMenuSectionHeight';

type NavigationMenuSectionRowEntranceEffectProps = {
  containerElement: HTMLElement;
  sectionId: string;
};

export const NavigationMenuSectionRowEntranceEffect = ({
  containerElement,
  sectionId,
}: NavigationMenuSectionRowEntranceEffectProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const store = useStore();
  const duration = theme.animation.duration.normal;

  useLayoutEffect(() => {
    const renderedHeightAtom =
      navigationMenuSectionRenderedHeightFamilyState.atomFamily(sectionId);
    const rowElement = containerElement.firstElementChild;
    const previousSectionHeight = store.get(renderedHeightAtom);

    store.set(renderedHeightAtom, null);

    if (
      shouldReduceMotion === true ||
      !isDefined(rowElement) ||
      !isDefined(previousSectionHeight)
    ) {
      return;
    }

    const wasSectionHidden = previousSectionHeight === 0;
    const rowHeight = containerElement.getBoundingClientRect().height;
    const previousRowHeight = wasSectionHidden
      ? 0
      : previousSectionHeight +
        parseFloat(getComputedStyle(rowElement).paddingTop);

    if (Math.abs(rowHeight - previousRowHeight) < 1) {
      return;
    }

    animateNavigationMenuSectionHeight({
      element: containerElement,
      fromHeight: previousRowHeight,
      toHeight: rowHeight,
      duration,
      shouldFadeIn: wasSectionHidden,
    });
  }, [containerElement, duration, sectionId, shouldReduceMotion, store]);

  return null;
};
