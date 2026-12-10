import { isNonEmptyString } from '@sniptt/guards';

import { type NavigationDrawerTabCell } from '@/navigation/animation/types/NavigationDrawerTabCell';

const TAB_KEY_SELECTOR = '[data-navigation-drawer-tab-key]';

export const getNavigationDrawerTabCells = (
  switcher: HTMLElement,
): NavigationDrawerTabCell[] =>
  Array.from(switcher.children).flatMap((child) => {
    if (!(child instanceof HTMLElement) || 'dndDragging' in child.dataset) {
      return [];
    }

    const tabElement = child.matches(TAB_KEY_SELECTOR)
      ? child
      : child.querySelector<HTMLElement>(TAB_KEY_SELECTOR);
    const tabKey = tabElement?.dataset.navigationDrawerTabKey;

    if (!isNonEmptyString(tabKey)) {
      return [];
    }

    return [
      {
        tabKey,
        element: child,
        isDragPlaceholder: 'dndPlaceholder' in child.dataset,
      },
    ];
  });
