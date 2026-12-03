import { type Draggable } from '@dnd-kit/dom';
import { DragDropProvider, DragOverlay } from '@dnd-kit/react';
import { useStore } from 'jotai';
import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { RecordDragDropActiveDropTargetEffect } from '@/object-record/record-drag/components/RecordDragDropActiveDropTargetEffect';
import { useEndRecordDrag } from '@/object-record/record-drag/hooks/useEndRecordDrag';
import { useStartRecordDrag } from '@/object-record/record-drag/hooks/useStartRecordDrag';
import { type RecordDragData } from '@/object-record/record-drag/types/RecordDragData';
import { type RecordDragDropResult } from '@/object-record/record-drag/types/RecordDragDropResult';
import { draggedRecordIdsComponentState } from '@/object-record/record-drag/states/draggedRecordIdsComponentState';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';
import { DND_KIT_PROVIDER_PLUGINS_WITHOUT_DROP_ANIMATION } from '@/ui/utilities/drag-and-drop/constants/DndKitProviderPluginsWithoutDropAnimation';
import { DND_KIT_SENSORS } from '@/ui/utilities/drag-and-drop/constants/DndKitSensors';
import { DragDropItemDndContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemDndContext';
import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { type DragDropProviderDragEndEvent } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDragEndEvent';
import { type DragDropProviderDragMoveEvent } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDragMoveEvent';
import { type DragDropProviderDragOverEvent } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDragOverEvent';
import { type DragDropProviderDragStartEvent } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDragStartEvent';
import { type DragDropProviderDropTarget } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDropTarget';
import { getDestinationIndex } from '@/ui/utilities/drag-and-drop/utils/getDestinationIndex';
import { resolveDropFromPointer } from '@/ui/utilities/drag-and-drop/utils/resolveDropFromPointer';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

type RecordDragDropContextProviderProps = {
  getDroppableItemCount: (droppableId: string) => number;
  onRecordDrop: (result: RecordDragDropResult) => void;
  renderDragOverlay: (source: Draggable) => ReactNode;
  shouldPreventRecordDrag?: () => boolean;
  children: ReactNode;
};

export const RecordDragDropContextProvider = ({
  getDroppableItemCount,
  onRecordDrop,
  renderDragOverlay,
  shouldPreventRecordDrag,
  children,
}: RecordDragDropContextProviderProps) => {
  const selectedRecordIds = useAtomComponentSelectorCallbackState(
    selectedRecordIdsComponentSelector,
  );

  const draggedRecordIdsCallbackState = useAtomComponentStateCallbackState(
    draggedRecordIdsComponentState,
  );

  const store = useStore();

  const { startRecordDrag } = useStartRecordDrag();
  const { endRecordDrag } = useEndRecordDrag();

  const [activeDropTargetIndex, setActiveDropTargetIndex] = useState<
    number | null
  >(null);
  const [activeDroppableId, setActiveDroppableId] = useState<string | null>(
    null,
  );

  const clearDragState = () => {
    endRecordDrag();
    setActiveDropTargetIndex(null);
    setActiveDroppableId(null);
  };

  const handleDragStart = (
    event: DragDropProviderDragStartEvent<DragDropItemData>,
  ) => {
    const source = event.operation.source;
    const sourceData = source?.data as RecordDragData | undefined;

    if (!isDefined(source) || !isDefined(sourceData)) {
      return;
    }

    const currentSelectedRecordIds = store.get(selectedRecordIds);

    startRecordDrag(sourceData.recordId, currentSelectedRecordIds);
  };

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

  const handleDragMove = (
    event: DragDropProviderDragMoveEvent<DragDropItemData>,
  ) => {
    updateActiveDropTarget({
      target: event.operation.target,
      pointer: event.to ?? event.operation.position.current,
    });
  };

  const handleDragOver = (
    event: DragDropProviderDragOverEvent<DragDropItemData>,
  ) => {
    updateActiveDropTarget({
      target: event.operation.target,
      pointer: event.operation.position.current,
    });
  };

  const handleDragEnd = (
    event: DragDropProviderDragEndEvent<DragDropItemData>,
  ) => {
    const { source, target, position } = event.operation;
    const sourceData = source?.data as RecordDragData | undefined;

    if (event.canceled || !isDefined(source) || !isDefined(sourceData)) {
      clearDragState();
      return;
    }

    const resolvedDrop = resolveDropFromPointer({
      target,
      pointer: position.current,
      defaultOrientation: 'horizontal',
      getDroppableItemCount,
    });

    if (!isDefined(resolvedDrop)) {
      clearDragState();
      return;
    }

    // Drop targets mark the gap before them; convert it to the dragged record's final index.
    const destinationIndex = getDestinationIndex({
      dropTargetIndex: resolvedDrop.dropTargetIndex,
      sourceIndex: sourceData.index,
      sourceDroppableId: sourceData.droppableId,
      destinationDroppableId: resolvedDrop.droppableId,
    });

    const isSameDroppable = sourceData.droppableId === resolvedDrop.droppableId;

    // A multi-drag dropped in place still gathers the other dragged records
    const isMultiDrag = store.get(draggedRecordIdsCallbackState).length > 1;

    if (
      isSameDroppable &&
      destinationIndex === sourceData.index &&
      !isMultiDrag
    ) {
      clearDragState();
      return;
    }

    try {
      onRecordDrop({
        draggedRecordId: sourceData.recordId,
        sourceDroppableId: sourceData.droppableId,
        destinationDroppableId: resolvedDrop.droppableId,
        destinationIndex,
      });
    } finally {
      clearDragState();
    }
  };

  return (
    <DragDropItemDndContext.Provider
      value={{ activeDropTargetIndex, activeDroppableId }}
    >
      <DragDropProvider<DragDropItemData>
        sensors={DND_KIT_SENSORS}
        plugins={DND_KIT_PROVIDER_PLUGINS_WITHOUT_DROP_ANIMATION}
        onBeforeDragStart={(event) => {
          if (isDefined(shouldPreventRecordDrag) && shouldPreventRecordDrag()) {
            event.preventDefault();
          }
        }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <RecordDragDropActiveDropTargetEffect
          onDragMove={handleDragMove}
          onDragOver={handleDragOver}
        />
        {children}
        <DragOverlay>{renderDragOverlay}</DragOverlay>
      </DragDropProvider>
    </DragDropItemDndContext.Provider>
  );
};
