import { useReducedMotion } from 'framer-motion';
import { useStore } from 'jotai';
import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useTheme } from 'twenty-ui/theme';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { NAVIGATION_MENU_SECTION_ROW_SELECTOR } from '@/navigation-menu-item/common/constants/NavigationMenuSectionRowSelector';
import { navigationMenuSectionRenderedHeightFamilyState } from '@/navigation-menu-item/common/states/navigationMenuSectionRenderedHeightFamilyState';
import { animateNavigationMenuElementHeight } from '@/navigation-menu-item/common/utils/animateNavigationMenuElementHeight';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const getRenderedBoxes = (element: Element): DOMRect[] =>
  getComputedStyle(element).display === 'contents'
    ? Array.from(element.children).flatMap(getRenderedBoxes)
    : [element.getBoundingClientRect()];

const getRenderedHeight = (containerElement: HTMLElement) => {
  const boxes = getRenderedBoxes(containerElement);

  if (boxes.length === 0) {
    return 0;
  }

  return (
    Math.max(...boxes.map((box) => box.bottom)) -
    Math.min(...boxes.map((box) => box.top))
  );
};

type NavigationMenuSectionModeTransitionEffectProps = {
  containerElement: HTMLElement;
  sectionId: string;
};

export const NavigationMenuSectionModeTransitionEffect = ({
  containerElement,
  sectionId,
}: NavigationMenuSectionModeTransitionEffectProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const store = useStore();
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const duration = theme.animation.duration.normal;

  useLayoutEffect(
    () => () => {
      const isSwitchingMode =
        isNavigationCustomizationEnabled !==
        store.get(isNavigationCustomizationEnabledSelector.atom);

      store.set(
        navigationMenuSectionRenderedHeightFamilyState.atomFamily(sectionId),
        isSwitchingMode ? getRenderedHeight(containerElement) : null,
      );
    },
    [containerElement, isNavigationCustomizationEnabled, sectionId, store],
  );

  useLayoutEffect(() => {
    const renderedHeightAtom =
      navigationMenuSectionRenderedHeightFamilyState.atomFamily(sectionId);
    const previousHeight = store.get(renderedHeightAtom);

    store.set(renderedHeightAtom, null);

    if (shouldReduceMotion || !isDefined(previousHeight)) {
      return;
    }

    const height = getRenderedHeight(containerElement);
    const rowElement = containerElement.closest<HTMLElement>(
      NAVIGATION_MENU_SECTION_ROW_SELECTOR,
    );
    const animatedElement = rowElement ?? containerElement;
    const paddedRowElement = rowElement?.firstElementChild;
    const rowTopSpacing = isDefined(paddedRowElement)
      ? parseFloat(getComputedStyle(paddedRowElement).paddingTop)
      : 0;
    const fromHeight =
      previousHeight === 0 ? 0 : previousHeight + rowTopSpacing;
    const toHeight = isDefined(rowElement)
      ? rowElement.getBoundingClientRect().height
      : height;

    if (Math.abs(toHeight - fromHeight) < 1) {
      return;
    }

    const listElement = animatedElement.parentElement;
    const collapsedListGap =
      toHeight === 0 && isDefined(listElement)
        ? parseFloat(getComputedStyle(listElement).rowGap) || 0
        : 0;

    if (!isDefined(rowElement)) {
      containerElement.style.display = 'block';
    }

    animateNavigationMenuElementHeight({
      element: animatedElement,
      fromHeight,
      toHeight,
      duration,
      shouldFadeIn: previousHeight === 0,
      toMarginBottom: -collapsedListGap,
    }).then(() => {
      containerElement.style.display = '';
    });
  }, [containerElement, duration, sectionId, shouldReduceMotion, store]);

  return null;
};
