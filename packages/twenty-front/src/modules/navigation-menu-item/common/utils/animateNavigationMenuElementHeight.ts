import { animate } from 'framer-motion';

type AnimateNavigationMenuElementHeightParams = {
  element: HTMLElement;
  fromHeight: number;
  toHeight: number;
  duration: number;
  shouldFadeIn?: boolean;
  toMarginBottom?: number;
};

export const animateNavigationMenuElementHeight = ({
  element,
  fromHeight,
  toHeight,
  duration,
  shouldFadeIn = false,
  toMarginBottom = 0,
}: AnimateNavigationMenuElementHeightParams) => {
  element.style.height = `${fromHeight}px`;
  element.style.overflow = 'hidden';
  element.style.opacity = shouldFadeIn ? '0' : '';

  return new Promise<void>((resolve) => {
    requestAnimationFrame(() =>
      animate(
        element,
        {
          height: [fromHeight, toHeight],
          opacity: shouldFadeIn ? [0, 1] : 1,
          marginBottom: toMarginBottom,
        },
        { duration, ease: 'easeInOut' },
      ).then(() => {
        element.style.height = '';
        element.style.overflow = '';
        element.style.opacity = '';
        element.style.marginBottom = '';
        resolve();
      }),
    );
  });
};
