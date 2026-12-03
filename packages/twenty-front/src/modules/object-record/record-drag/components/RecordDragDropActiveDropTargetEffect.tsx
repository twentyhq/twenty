import { useDragDropMonitor } from '@dnd-kit/react';

import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { type DragDropProviderDragMoveEvent } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDragMoveEvent';
import { type DragDropProviderDragOverEvent } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDragOverEvent';

type RecordDragDropActiveDropTargetEffectProps = {
  onDragMove: (event: DragDropProviderDragMoveEvent<DragDropItemData>) => void;
  onDragOver: (event: DragDropProviderDragOverEvent<DragDropItemData>) => void;
};

export const RecordDragDropActiveDropTargetEffect = ({
  onDragMove,
  onDragOver,
}: RecordDragDropActiveDropTargetEffectProps) => {
  useDragDropMonitor<DragDropItemData>({ onDragMove, onDragOver });

  return null;
};
