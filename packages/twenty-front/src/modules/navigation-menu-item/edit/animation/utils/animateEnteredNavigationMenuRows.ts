import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { type NavigationMenuRowSnapshot } from '@/navigation-menu-item/edit/animation/types/NavigationMenuRowSnapshot';
import { animateNavigationMenuRow } from '@/navigation-menu-item/edit/animation/utils/animateNavigationMenuRow';
import { isNavigationMenuRowAnimating } from '@/navigation-menu-item/edit/animation/utils/isNavigationMenuRowAnimating';

const animateRowEntrance = ({
  element,
  durationInMs,
}: {
  element: HTMLElement;
  durationInMs: number;
}) => {
  const { marginTop, marginBottom } = getComputedStyle(element);
  const collapsedMarginBottom = -(
    element.offsetHeight + (parseFloat(marginTop) || 0)
  );

  animateNavigationMenuRow({
    element,
    keyframes: [
      {
        marginBottom: `${collapsedMarginBottom}px`,
        clipPath: doNotTranslate('inset(0 0 100% 0)'),
        opacity: 0,
      },
      {
        marginBottom,
        clipPath: doNotTranslate('inset(0 0 0 0)'),
        opacity: 1,
      },
    ],
    durationInMs,
  });
};

export const animateEnteredNavigationMenuRows = ({
  enteredRows,
  previousListElements,
  durationInMs,
}: {
  enteredRows: NavigationMenuRowSnapshot[];
  previousListElements: Set<HTMLElement>;
  durationInMs: number;
}) => {
  const enteredRowKeys = new Set(enteredRows.map(({ key }) => key));

  for (const { element, listElement, ancestorRowKey } of enteredRows) {
    const isInsideEnteredRow =
      isDefined(ancestorRowKey) && enteredRowKeys.has(ancestorRowKey);

    if (
      isInsideEnteredRow ||
      !isDefined(listElement) ||
      !previousListElements.has(listElement) ||
      isNavigationMenuRowAnimating(element)
    ) {
      continue;
    }

    animateRowEntrance({ element, durationInMs });
  }
};
