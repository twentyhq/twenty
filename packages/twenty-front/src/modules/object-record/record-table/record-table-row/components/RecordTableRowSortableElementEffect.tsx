import { type RefObject, useEffect } from 'react';

type RecordTableRowSortableElementEffectProps = {
  rowElementRef: RefObject<HTMLDivElement | null>;
  setSortableElement: (element: Element | null) => void;
};

export const RecordTableRowSortableElementEffect = ({
  rowElementRef,
  setSortableElement,
}: RecordTableRowSortableElementEffectProps) => {
  useEffect(() => {
    setSortableElement(rowElementRef.current);
  }, [rowElementRef, setSortableElement]);

  return null;
};
