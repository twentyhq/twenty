import { useEffect, useState } from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';

export const useElementSize = <TElement extends HTMLElement>() => {
  const [element, setElement] = useState<TElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!isDefined(element) || !isDefined(globalThis.ResizeObserver)) {
      return;
    }

    const resizeObserver = new ResizeObserver(([entry]) => {
      if (isDefined(entry)) {
        setSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    resizeObserver.observe(element);

    return () => resizeObserver.disconnect();
  }, [element]);

  return { element, ref: setElement, ...size };
};
