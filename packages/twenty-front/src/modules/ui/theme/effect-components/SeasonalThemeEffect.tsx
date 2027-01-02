import { useLayoutEffect } from 'react';

type SeasonalThemeEffectProps = {
  isActive: boolean;
  className: string;
  faviconImage: string;
};

export const SeasonalThemeEffect = ({
  isActive,
  className,
  faviconImage,
}: SeasonalThemeEffectProps) => {
  useLayoutEffect(() => {
    document.documentElement.classList.toggle(className, isActive);
  }, [className, isActive]);

  useLayoutEffect(() => {
    if (!isActive) {
      return;
    }

    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = faviconImage;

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
  }, [faviconImage, isActive]);

  return null;
};
