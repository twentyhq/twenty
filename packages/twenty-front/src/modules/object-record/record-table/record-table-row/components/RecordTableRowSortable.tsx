import { useSortable } from '@dnd-kit/react/sortable';
import { styled } from '@linaria/react';
import { type ReactNode, useState } from 'react';
import { v4 } from 'uuid';

import { isRecordIdPrimaryDragComponentFamilyState } from '@/object-record/record-drag/states/isRecordIdPrimaryDragComponentFamilyState';
import { isRecordIdSecondaryDragMultipleComponentFamilyState } from '@/object-record/record-drag/states/isRecordIdSecondaryDragMultipleComponentFamilyState';
import { type RecordDragData } from '@/object-record/record-drag/types/RecordDragData';
import { RECORD_TABLE_ROW_DND_TYPE } from '@/object-record/record-table/constants/RecordTableRowDndType';
import { TABLE_Z_INDEX } from '@/object-record/record-table/constants/TableZIndex';
import { RecordTableRowDraggableContextProvider } from '@/object-record/record-table/contexts/RecordTableRowDraggableContext';
import { RecordTableTr } from '@/object-record/record-table/record-table-row/components/RecordTableTr';
import { DragDropItemDropTarget } from '@/ui/utilities/drag-and-drop/components/DragDropItemDropTarget';
import { DND_KIT_PLUGINS_WITHOUT_OPTIMISTIC } from '@/ui/utilities/drag-and-drop/constants/DndKitPluginsWithoutOptimistic';
import { DRAG_SOURCE_OPACITY } from '@/ui/utilities/drag-and-drop/constants/DragSourceOpacity';
import { DragDropItemSortableHandleRefContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemSortableHandleRefContext';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';

// Above TABLE_Z_INDEX.cell.sticky so sticky cells don't paint over the insertion line.
const StyledRowDropTargetSlot = styled.div`
  left: 0;
  position: absolute;
  right: 0;
  top: -1px;
  z-index: ${TABLE_Z_INDEX.rowDropLine};
`;

const NOT_DRAGGING_ROW_CONTEXT_VALUE = { isDragging: false };

type RecordTableRowSortableProps = {
  recordId: string;
  index: number;
  droppableId: string;
  children: ReactNode;
};

export const RecordTableRowSortable = ({
  recordId,
  index,
  droppableId,
  children,
}: RecordTableRowSortableProps) => {
  const isRecordIdSecondaryDragMultiple = useAtomComponentFamilyStateValue(
    isRecordIdSecondaryDragMultipleComponentFamilyState,
    { recordId },
  );

  const isRecordIdPrimaryDrag = useAtomComponentFamilyStateValue(
    isRecordIdPrimaryDragComponentFamilyState,
    { recordId },
  );

  const rowDragData: RecordDragData = {
    droppableId,
    index,
    recordId,
  };

  // Stable per instance: dnd-kit breaks a row when its id changes while mounted.
  const [sortableId] = useState(() => v4());

  const { ref, handleRef, isDragSource } = useSortable({
    id: sortableId,
    index,
    group: droppableId,
    type: RECORD_TABLE_ROW_DND_TYPE,
    accept: RECORD_TABLE_ROW_DND_TYPE,
    data: rowDragData,
    transition: null,
    plugins: DND_KIT_PLUGINS_WITHOUT_OPTIMISTIC,
    feedback: 'clone',
  });

  return (
    <RecordTableTr
      recordId={recordId}
      ref={ref}
      style={{
        opacity:
          isRecordIdPrimaryDrag || isRecordIdSecondaryDragMultiple
            ? DRAG_SOURCE_OPACITY
            : undefined,
      }}
      isDragging={false}
      data-testid={`row-id-${recordId}`}
      data-selectable-id={recordId}
    >
      <DragDropItemSortableHandleRefContext.Provider value={handleRef}>
        <RecordTableRowDraggableContextProvider
          value={NOT_DRAGGING_ROW_CONTEXT_VALUE}
        >
          {children}
        </RecordTableRowDraggableContextProvider>
      </DragDropItemSortableHandleRefContext.Provider>
      {!isDragSource && (
        <StyledRowDropTargetSlot>
          <DragDropItemDropTarget
            index={index}
            droppableId={droppableId}
            orientation="horizontal"
            compact
            seamAligned
          />
        </StyledRowDropTargetSlot>
      )}
    </RecordTableTr>
  );
};
