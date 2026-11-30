import { type RefObject, useEffect, useRef } from 'react';

// Keeps the end of a growing list in view, such as a chat while a reply streams in
export const useScrollIntoViewOnChange = <TElement extends HTMLElement>(
  changeKeys: unknown[],
): RefObject<TElement | null> => {
  const elementRef = useRef<TElement>(null);

  useEffect(() => {
    elementRef.current?.scrollIntoView({ block: 'end' });
  }, changeKeys);

  return elementRef;
};
