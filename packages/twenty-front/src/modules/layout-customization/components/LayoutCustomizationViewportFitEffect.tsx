import { type RefObject, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING } from '@/layout-customization/constants/LayoutCustomizationViewportPadding';
import { computeLayoutCustomizationFit } from '@/layout-customization/utils/computeLayoutCustomizationFit';

type LayoutCustomizationViewportFitEffectProps = {
  viewportRef: RefObject<HTMLElement | null>;
};

export const LayoutCustomizationViewportFitEffect = ({
  viewportRef,
}: LayoutCustomizationViewportFitEffectProps) => {
  useEffect(() => {
    const viewport = viewportRef.current;

    if (!isDefined(viewport)) {
      return;
    }

    const resizeObserver = new ResizeObserver(([entry]) => {
      if (!isDefined(entry)) {
        return;
      }

      const { scaleX, scaleY } = computeLayoutCustomizationFit({
        viewportWidth: entry.contentRect.width,
        viewportHeight: entry.contentRect.height,
        padding: LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING,
      });

      viewport.style.setProperty(
        '--layout-customization-offset',
        `${LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING}px`,
      );
      viewport.style.setProperty(
        '--layout-customization-scale-x',
        String(scaleX),
      );
      viewport.style.setProperty(
        '--layout-customization-scale-y',
        String(scaleY),
      );
    });

    resizeObserver.observe(viewport);

    return () => resizeObserver.disconnect();
  }, [viewportRef]);

  return null;
};
