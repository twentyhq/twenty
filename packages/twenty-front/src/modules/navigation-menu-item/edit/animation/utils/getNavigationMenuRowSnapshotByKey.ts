import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_INSERTION_PREVIEW_ROW_KEY } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuInsertionPreviewRowKey';
import { NAVIGATION_MENU_ROW_LIST_SELECTOR } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuRowListSelector';
import { type NavigationMenuRowSnapshot } from '@/navigation-menu-item/edit/animation/types/NavigationMenuRowSnapshot';
import { getNavigationMenuRowTopInParent } from '@/navigation-menu-item/edit/animation/utils/getNavigationMenuRowTopInParent';

const ROW_SELECTOR = '[data-navigation-menu-row-key]';
const INSERTION_PREVIEW_SELECTOR = '[data-navigation-menu-insertion-preview]';

const getFollowingElement = (element: HTMLElement): HTMLElement | null => {
  let current: HTMLElement | null = element;

  while (
    isDefined(current) &&
    !isDefined(current.nextElementSibling) &&
    !current.matches(NAVIGATION_MENU_ROW_LIST_SELECTOR)
  ) {
    current = current.parentElement;
  }

  const followingElement = current?.nextElementSibling;

  return followingElement instanceof HTMLElement ? followingElement : null;
};

const getListChild = (element: HTMLElement) => {
  const listElement = element.closest<HTMLElement>(
    NAVIGATION_MENU_ROW_LIST_SELECTOR,
  );
  let listChild = element;

  while (
    isDefined(listElement) &&
    isDefined(listChild.parentElement) &&
    listChild.parentElement !== listElement
  ) {
    listChild = listChild.parentElement;
  }

  return listChild;
};

const getRowSnapshot = ({
  key,
  element,
}: {
  key: string;
  element: HTMLElement;
}): NavigationMenuRowSnapshot => {
  const followingElement = getFollowingElement(element);

  return {
    key,
    element,
    parentElement: element.parentElement,
    listElement: element.closest<HTMLElement>(
      NAVIGATION_MENU_ROW_LIST_SELECTOR,
    ),
    ancestorRowKey:
      element.parentElement?.closest<HTMLElement>(ROW_SELECTOR)?.dataset
        .navigationMenuRowKey ?? null,
    top: getNavigationMenuRowTopInParent(element),
    followingElement,
    followingElementTop: isDefined(followingElement)
      ? getNavigationMenuRowTopInParent(followingElement)
      : 0,
  };
};

export const getNavigationMenuRowSnapshotByKey = () => {
  const rowSnapshotByKey = new Map<string, NavigationMenuRowSnapshot>();

  for (const element of document.querySelectorAll<HTMLElement>(ROW_SELECTOR)) {
    const key = element.dataset.navigationMenuRowKey;

    if (isDefined(key)) {
      rowSnapshotByKey.set(
        key,
        getRowSnapshot({ key, element: getListChild(element) }),
      );
    }
  }

  const insertionPreviewElement = document.querySelector<HTMLElement>(
    INSERTION_PREVIEW_SELECTOR,
  );

  if (isDefined(insertionPreviewElement)) {
    rowSnapshotByKey.set(
      NAVIGATION_MENU_INSERTION_PREVIEW_ROW_KEY,
      getRowSnapshot({
        key: NAVIGATION_MENU_INSERTION_PREVIEW_ROW_KEY,
        element: insertionPreviewElement,
      }),
    );
  }

  return rowSnapshotByKey;
};
