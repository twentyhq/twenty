import { isDefined } from 'twenty-shared/utils';

type ScrollReserve = {
  amount: number;
  basePaddingBottom: number;
  initialInlinePaddingBottom: string;
  isListening: boolean;
};

const scrollReserveByContainer = new WeakMap<HTMLElement, ScrollReserve>();

const getScrollContainer = (element: HTMLElement) => {
  let current = element.parentElement;

  while (isDefined(current)) {
    if (
      current.scrollHeight > current.clientHeight &&
      /(auto|scroll)/.test(getComputedStyle(current).overflowY)
    ) {
      return current;
    }
    current = current.parentElement;
  }

  return null;
};

const getScrollReserve = (scrollContainer: HTMLElement) => {
  const existingReserve = scrollReserveByContainer.get(scrollContainer);

  if (isDefined(existingReserve)) {
    return existingReserve;
  }

  const reserve: ScrollReserve = {
    amount: 0,
    basePaddingBottom: parseFloat(
      getComputedStyle(scrollContainer).paddingBottom,
    ),
    initialInlinePaddingBottom: scrollContainer.style.paddingBottom,
    isListening: false,
  };

  scrollReserveByContainer.set(scrollContainer, reserve);

  return reserve;
};

const setReserveAmount = (
  scrollContainer: HTMLElement,
  reserve: ScrollReserve,
  amount: number,
) => {
  reserve.amount = Math.max(0, amount);
  scrollContainer.style.paddingBottom =
    reserve.amount > 0
      ? `${reserve.basePaddingBottom + reserve.amount}px`
      : reserve.initialInlinePaddingBottom;
};

const releaseReserveOutOfView = (scrollContainer: HTMLElement) => {
  const reserve = getScrollReserve(scrollContainer);
  const visibleReserve =
    scrollContainer.scrollTop +
    scrollContainer.clientHeight -
    (scrollContainer.scrollHeight - reserve.amount);

  setReserveAmount(
    scrollContainer,
    reserve,
    Math.min(reserve.amount, visibleReserve),
  );

  if (reserve.amount === 0 && reserve.isListening) {
    scrollContainer.removeEventListener('scroll', handleScroll);
    reserve.isListening = false;
  }
};

const handleScroll = (event: Event) => {
  if (event.currentTarget instanceof HTMLElement) {
    releaseReserveOutOfView(event.currentTarget);
  }
};

export const holdElementInViewport = ({
  element,
  durationInMs,
  upcomingShrinkInPx = 0,
}: {
  element: HTMLElement;
  durationInMs: number;
  upcomingShrinkInPx?: number;
}) => {
  const scrollContainer = getScrollContainer(element);

  if (!isDefined(scrollContainer)) {
    return;
  }

  const reserve = getScrollReserve(scrollContainer);
  const initialTop = element.getBoundingClientRect().top;
  const initialOverflowAnchor = scrollContainer.style.overflowAnchor;

  setReserveAmount(
    scrollContainer,
    reserve,
    reserve.amount + upcomingShrinkInPx,
  );
  scrollContainer.style.overflowAnchor = 'none';

  const startTime = performance.now();

  const keepInPlace = () => {
    const drift = element.getBoundingClientRect().top - initialTop;

    if (drift !== 0) {
      scrollContainer.scrollTop += drift;
    }

    if (performance.now() - startTime < durationInMs) {
      requestAnimationFrame(keepInPlace);
      return;
    }

    scrollContainer.style.overflowAnchor = initialOverflowAnchor;
    releaseReserveOutOfView(scrollContainer);

    if (reserve.amount > 0 && !reserve.isListening) {
      scrollContainer.addEventListener('scroll', handleScroll, {
        passive: true,
      });
      reserve.isListening = true;
    }
  };

  requestAnimationFrame(keepInPlace);
};
