import { type RefObject, useEffect, useRef } from 'react';

export const useScrollIntoViewOnChange = <TElement extends HTMLElement>(
  changeKeys: unknown[],
): RefObject<TElement | null> => {
  const elementRef = useRef<TElement>(null);

  useEffect(() => {
    elementRef.current?.scrollIntoView({ block: 'end' });
  }, changeKeys);

  return elementRef;
};
