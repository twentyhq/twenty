import { useSortable } from '@dnd-kit/react/sortable';
import { styled } from '@linaria/react';
import { useLayoutEffect, useState } from 'react';
import { v4 } from 'uuid';

import { RECORD_TABLE_ROW_DND_TYPE } from '@/object-record/record-table/constants/RecordTableRowDndType';
import { TABLE_Z_INDEX } from '@/object-record/record-table/constants/TableZIndex';
import { type RecordDragData } from '@/object-record/record-drag/types/RecordDragData';
import { DragDropItemDropTarget } from '@/ui/utilities/drag-and-drop/components/DragDropItemDropTarget';
import { DND_KIT_PLUGINS_WITHOUT_OPTIMISTIC } from '@/ui/utilities/drag-and-drop/constants/DndKitPluginsWithoutOptimistic';

// Above TABLE_Z_INDEX.cell.sticky so sticky cells don't paint over the insertion line.
const StyledRowDropTargetSlot = styled.div`
  left: 0;
  position: absolute;
  right: 0;
  top: -1px;
  z-index: ${TABLE_Z_INDEX.rowDropLine};

  &[data-first-row='true'] {
    top: 0;
  }
`;

type RecordTableRowSortableProps = {
  recordId: string;
  index: number;
  droppableId: string;
  isDragDisabled?: boolean;
  rowElement: HTMLDivElement | null;
  handleElement: Element | null;
};

export const RecordTableRowSortable = ({
  recordId,
  index,
  droppableId,
  isDragDisabled,
  rowElement,
  handleElement,
}: RecordTableRowSortableProps) => {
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
    disabled: isDragDisabled,
    transition: null,
    plugins: DND_KIT_PLUGINS_WITHOUT_OPTIMISTIC,
    feedback: 'clone',
  });

  useLayoutEffect(() => {
    ref(rowElement);
  }, [ref, rowElement]);

  useLayoutEffect(() => {
    handleRef(handleElement);
  }, [handleRef, handleElement]);

  if (isDragSource) {
    return null;
  }

  return (
    <StyledRowDropTargetSlot data-first-row={index === 0}>
      <DragDropItemDropTarget
        index={index}
        droppableId={droppableId}
        orientation="horizontal"
        compact
        seamAligned
      />
    </StyledRowDropTargetSlot>
  );
};
