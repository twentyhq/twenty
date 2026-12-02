import { useReducedMotion } from 'framer-motion';
import { useStore } from 'jotai';
import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useTheme } from 'twenty-ui/theme';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { navigationMenuSectionRenderedHeightFamilyState } from '@/navigation-menu-item/common/states/navigationMenuSectionRenderedHeightFamilyState';
import { animateNavigationMenuSectionHeight } from '@/navigation-menu-item/common/utils/animateNavigationMenuSectionHeight';
import { getNavigationMenuSectionRenderedHeight } from '@/navigation-menu-item/common/utils/getNavigationMenuSectionRenderedHeight';

type NavigationMenuSectionModeTransitionEffectProps = {
  containerElement: HTMLElement;
  sectionId: string;
  isEditable: boolean;
};

export const NavigationMenuSectionModeTransitionEffect = ({
  containerElement,
  sectionId,
  isEditable,
}: NavigationMenuSectionModeTransitionEffectProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const store = useStore();
  const duration = theme.animation.duration.normal;

  useLayoutEffect(
    () => () => {
      const isSwitchingMode =
        isEditable !== store.get(isLayoutCustomizationModeEnabledState.atom);

      store.set(
        navigationMenuSectionRenderedHeightFamilyState.atomFamily(sectionId),
        isSwitchingMode
          ? getNavigationMenuSectionRenderedHeight(containerElement)
          : null,
      );
    },
    [containerElement, isEditable, sectionId, store],
  );

  useLayoutEffect(() => {
    if (isEditable) {
      return;
    }

    const renderedHeightAtom =
      navigationMenuSectionRenderedHeightFamilyState.atomFamily(sectionId);
    const listElement = containerElement.parentElement;
    const previousHeight = store.get(renderedHeightAtom);

    store.set(renderedHeightAtom, null);

    if (
      shouldReduceMotion === true ||
      !isDefined(listElement) ||
      !isDefined(previousHeight)
    ) {
      return;
    }

    const height = getNavigationMenuSectionRenderedHeight(containerElement);

    if (Math.abs(height - previousHeight) < 1) {
      return;
    }

    containerElement.style.display = 'block';

    animateNavigationMenuSectionHeight({
      element: containerElement,
      fromHeight: previousHeight,
      toHeight: height,
      duration,
      toMarginBottom:
        height === 0 ? -parseFloat(getComputedStyle(listElement).rowGap) : 0,
    }).then(() => {
      containerElement.style.display = '';
    });
  }, [
    containerElement,
    duration,
    isEditable,
    sectionId,
    shouldReduceMotion,
    store,
  ]);

  return null;
};
