import { useLayoutEffect } from 'react';

import { CHRISTMAS_CLASS_NAME } from '@/christmas/constants/ChristmasClassName';
import { CHRISTMAS_FAVICON_IMAGE } from '@/christmas/constants/ChristmasFaviconImage';

type ChristmasThemeEffectProps = {
  isActive: boolean;
};

export const ChristmasThemeEffect = ({
  isActive,
}: ChristmasThemeEffectProps) => {
  useLayoutEffect(() => {
    document.documentElement.classList.toggle(CHRISTMAS_CLASS_NAME, isActive);
  }, [isActive]);

  useLayoutEffect(() => {
    if (!isActive) {
      return;
    }

    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = CHRISTMAS_FAVICON_IMAGE;

    const keepFaviconLast = () => {
      if (document.head.lastElementChild !== favicon) {
        document.head.appendChild(favicon);
      }
    };

    keepFaviconLast();

    const observer = new MutationObserver(keepFaviconLast);

    observer.observe(document.head, { childList: true });

    return () => {
      observer.disconnect();
      favicon.remove();
    };
  }, [isActive]);

  return null;
};
