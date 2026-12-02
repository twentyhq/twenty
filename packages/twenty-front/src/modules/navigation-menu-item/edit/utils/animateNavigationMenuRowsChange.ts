import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

const ROW_SELECTOR = '[data-navigation-menu-row-key]';
const INSERTION_PREVIEW_SELECTOR = '[data-navigation-menu-insertion-preview]';
const INSERTION_PREVIEW_ROW_KEY = 'insertion-preview';
const ROW_LIST_SELECTOR = '[data-navigation-menu-row-list]';
const ROW_ANIMATION_ID = 'navigation-menu-row';
const ROW_ANIMATION_EASING = 'ease-in-out';
const MINIMUM_ANIMATED_OFFSET_IN_PX = 1;

type NavigationMenuRowSnapshot = {
  key: string;
  element: HTMLElement;
  parentElement: HTMLElement | null;
  listElement: HTMLElement | null;
  ancestorRowKey: string | null;
  top: number;
  followingElement: HTMLElement | null;
  followingElementTop: number;
};

const getTopInParent = (element: HTMLElement) =>
  element.getBoundingClientRect().top -
  (element.parentElement?.getBoundingClientRect().top ?? 0);

const getFollowingElement = (element: HTMLElement): HTMLElement | null => {
  let current: HTMLElement | null = element;

  while (
    isDefined(current) &&
    !isDefined(current.nextElementSibling) &&
    !current.matches(ROW_LIST_SELECTOR)
  ) {
    current = current.parentElement;
  }

  const followingElement = current?.nextElementSibling;

  return followingElement instanceof HTMLElement ? followingElement : null;
};

const getListChild = (element: HTMLElement) => {
  const listElement = element.closest<HTMLElement>(ROW_LIST_SELECTOR);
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
    listElement: element.closest<HTMLElement>(ROW_LIST_SELECTOR),
    ancestorRowKey:
      element.parentElement?.closest<HTMLElement>(ROW_SELECTOR)?.dataset
        .navigationMenuRowKey ?? null,
    top: getTopInParent(element),
    followingElement,
    followingElementTop: isDefined(followingElement)
      ? getTopInParent(followingElement)
      : 0,
  };
};

const getRowSnapshotByKey = () => {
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
      INSERTION_PREVIEW_ROW_KEY,
      getRowSnapshot({
        key: INSERTION_PREVIEW_ROW_KEY,
        element: insertionPreviewElement,
      }),
    );
  }

  return rowSnapshotByKey;
};

const isRowAnimating = (element: HTMLElement) =>
  element
    .getAnimations()
    .some((animation) => animation.id === ROW_ANIMATION_ID);

const animateRow = ({
  element,
  keyframes,
  durationInMs,
}: {
  element: HTMLElement;
  keyframes: Keyframe[];
  durationInMs: number;
}) => {
  const animation = element.animate(keyframes, {
    duration: durationInMs,
    easing: ROW_ANIMATION_EASING,
  });

  animation.id = ROW_ANIMATION_ID;
  animation.pause();
  requestAnimationFrame(() => {
    if (animation.playState === 'paused') {
      animation.play();
    }
  });
};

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

  animateRow({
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

const animateEnteredRows = ({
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
      isRowAnimating(element)
    ) {
      continue;
    }

    animateRowEntrance({ element, durationInMs });
  }
};

const animateGapsLeftByExitedRows = ({
  exitedRows,
  enteredRows,
  durationInMs,
}: {
  exitedRows: NavigationMenuRowSnapshot[];
  enteredRows: NavigationMenuRowSnapshot[];
  durationInMs: number;
}) => {
  const changedElements = new Set(
    [...enteredRows, ...exitedRows].map(({ element }) => element),
  );

  for (const { followingElement, followingElementTop } of exitedRows) {
    if (
      !isDefined(followingElement) ||
      !followingElement.isConnected ||
      changedElements.has(followingElement) ||
      isRowAnimating(followingElement)
    ) {
      continue;
    }

    const closedGap = followingElementTop - getTopInParent(followingElement);

    if (closedGap < MINIMUM_ANIMATED_OFFSET_IN_PX) {
      continue;
    }

    const marginTop =
      parseFloat(getComputedStyle(followingElement).marginTop) || 0;

    animateRow({
      element: followingElement,
      keyframes: [
        { marginTop: `${marginTop + closedGap}px` },
        { marginTop: `${marginTop}px` },
      ],
      durationInMs,
    });
  }
};

const getRowKeysFromTopToBottom = (rows: NavigationMenuRowSnapshot[]) =>
  rows.toSorted((rowA, rowB) => rowA.top - rowB.top).map(({ key }) => key);

const animateReorderedSiblingRows = ({
  siblingRows,
  previousRowSnapshotByKey,
  durationInMs,
}: {
  siblingRows: NavigationMenuRowSnapshot[];
  previousRowSnapshotByKey: Map<string, NavigationMenuRowSnapshot>;
  durationInMs: number;
}) => {
  const previousSiblingRows = siblingRows
    .map(({ key }) => previousRowSnapshotByKey.get(key))
    .filter(isDefined);

  if (
    getRowKeysFromTopToBottom(previousSiblingRows).join() ===
    getRowKeysFromTopToBottom(siblingRows).join()
  ) {
    return;
  }

  for (const { key, element, top } of siblingRows) {
    const offset = (previousRowSnapshotByKey.get(key)?.top ?? top) - top;

    if (
      Math.abs(offset) < MINIMUM_ANIMATED_OFFSET_IN_PX ||
      isRowAnimating(element)
    ) {
      continue;
    }

    animateRow({
      element,
      keyframes: [
        { transform: `translateY(${offset}px)` },
        { transform: 'translateY(0)' },
      ],
      durationInMs,
    });
  }
};

const playNavigationMenuRowsChange = ({
  previousRowSnapshotByKey,
  previousListElements,
  durationInMs,
}: {
  previousRowSnapshotByKey: Map<string, NavigationMenuRowSnapshot>;
  previousListElements: Set<HTMLElement>;
  durationInMs: number;
}) => {
  const rowSnapshotByKey = getRowSnapshotByKey();
  const rows = [...rowSnapshotByKey.values()];
  const isKeptRow = (row: NavigationMenuRowSnapshot) =>
    row.element === previousRowSnapshotByKey.get(row.key)?.element;
  const enteredRows = rows.filter((row) => !isKeptRow(row));
  const keptRows = rows.filter(isKeptRow);
  const exitedRows = [...previousRowSnapshotByKey.values()].filter(
    (previousRow) =>
      previousRow.element !== rowSnapshotByKey.get(previousRow.key)?.element,
  );

  animateEnteredRows({ enteredRows, previousListElements, durationInMs });
  animateGapsLeftByExitedRows({ exitedRows, enteredRows, durationInMs });

  const parentElements = new Set(
    keptRows.map(({ parentElement }) => parentElement),
  );

  for (const parentElement of parentElements) {
    animateReorderedSiblingRows({
      siblingRows: keptRows.filter(
        (row) => row.parentElement === parentElement,
      ),
      previousRowSnapshotByKey,
      durationInMs,
    });
  }
};

export const animateNavigationMenuRowsChange = <TResult>({
  change,
  durationInMs,
}: {
  change: () => TResult;
  durationInMs: number;
}): TResult => {
  for (const animation of document.getAnimations()) {
    if (animation.id === ROW_ANIMATION_ID) {
      animation.finish();
    }
  }

  const previousRowSnapshotByKey = getRowSnapshotByKey();
  const previousListElements = new Set(
    document.querySelectorAll<HTMLElement>(ROW_LIST_SELECTOR),
  );

  const result = change();

  requestAnimationFrame(() =>
    playNavigationMenuRowsChange({
      previousRowSnapshotByKey,
      previousListElements,
      durationInMs,
    }),
  );

  return result;
};
