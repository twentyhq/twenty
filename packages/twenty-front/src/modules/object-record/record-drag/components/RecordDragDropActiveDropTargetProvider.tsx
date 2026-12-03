import { useDragDropMonitor } from '@dnd-kit/react';
import { type ReactNode, useState } from 'react';

import { DragDropItemDndContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemDndContext';
import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { type DragDropProviderDropTarget } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDropTarget';
import { resolveDropFromPointer } from '@/ui/utilities/drag-and-drop/utils/resolveDropFromPointer';

type RecordDragDropActiveDropTargetProviderProps = {
  getDroppableItemCount: (droppableId: string) => number;
  children: ReactNode;
};

export const RecordDragDropActiveDropTargetProvider = ({
  getDroppableItemCount,
  children,
}: RecordDragDropActiveDropTargetProviderProps) => {
  const [activeDropTargetIndex, setActiveDropTargetIndex] = useState<
    number | null
  >(null);
  const [activeDroppableId, setActiveDroppableId] = useState<string | null>(
    null,
  );

  const updateActiveDropTarget = ({
    target,
    pointer,
  }: {
    target: DragDropProviderDropTarget<DragDropItemData>;
    pointer: { x: number; y: number };
  }) => {
    const resolvedDrop = resolveDropFromPointer({
      target,
      pointer,
      defaultOrientation: 'horizontal',
      getDroppableItemCount,
    });

    setActiveDropTargetIndex(resolvedDrop?.dropTargetIndex ?? null);
    setActiveDroppableId(resolvedDrop?.droppableId ?? null);
  };

  useDragDropMonitor<DragDropItemData>({
    onDragMove: (event) =>
      updateActiveDropTarget({
        target: event.operation.target,
        pointer: event.to ?? event.operation.position.current,
      }),
    onDragOver: (event) =>
      updateActiveDropTarget({
        target: event.operation.target,
        pointer: event.operation.position.current,
      }),
    onDragEnd: () => {
      setActiveDropTargetIndex(null);
      setActiveDroppableId(null);
    },
  });

  return (
    <DragDropItemDndContext.Provider
      value={{ activeDropTargetIndex, activeDroppableId }}
    >
      {children}
    </DragDropItemDndContext.Provider>
  );
};
