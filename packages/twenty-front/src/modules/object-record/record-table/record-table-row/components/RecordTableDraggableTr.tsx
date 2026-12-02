import { type ReactNode, useContext, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { isRecordIdPrimaryDragComponentFamilyState } from '@/object-record/record-drag/states/isRecordIdPrimaryDragComponentFamilyState';
import { isRecordIdSecondaryDragMultipleComponentFamilyState } from '@/object-record/record-drag/states/isRecordIdSecondaryDragMultipleComponentFamilyState';
import { RecordGroupContext } from '@/object-record/record-group/states/context/RecordGroupContext';
import { RecordTableRowDraggableContextProvider } from '@/object-record/record-table/contexts/RecordTableRowDraggableContext';
import { RecordTableRowSortableInRecordGroup } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortableInRecordGroup';
import { RecordTableRowSortableWithoutRecordGroup } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortableWithoutRecordGroup';
import { RecordTableTr } from '@/object-record/record-table/record-table-row/components/RecordTableTr';
import { DRAG_SOURCE_OPACITY } from '@/ui/utilities/drag-and-drop/constants/DragSourceOpacity';
import { DragDropItemSortableHandleRefContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemSortableHandleRefContext';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';

const NOT_DRAGGING_ROW_CONTEXT_VALUE = { isDragging: false };

type RecordTableDraggableTrProps = {
  className?: string;
  recordId: string;
  isDragDisabled?: boolean;
  onClick?: (event: React.MouseEvent<HTMLTableRowElement>) => void;
  children: ReactNode;
};

export const RecordTableDraggableTr = ({
  className,
  recordId,
  isDragDisabled,
  onClick,
  children,
}: RecordTableDraggableTrProps) => {
  const isRecordIdSecondaryDragMultiple = useAtomComponentFamilyStateValue(
    isRecordIdSecondaryDragMultipleComponentFamilyState,
    { recordId },
  );

  const isRecordIdPrimaryDrag = useAtomComponentFamilyStateValue(
    isRecordIdPrimaryDragComponentFamilyState,
    { recordId },
  );

  const { recordGroupId } = useContext(RecordGroupContext);

  const [rowElement, setRowElement] = useState<HTMLDivElement | null>(null);
  const [handleElement, setHandleElement] = useState<Element | null>(null);

  return (
    <RecordTableTr
      recordId={recordId}
      ref={setRowElement}
      className={className}
      style={{
        opacity:
          isRecordIdPrimaryDrag || isRecordIdSecondaryDragMultiple
            ? DRAG_SOURCE_OPACITY
            : undefined,
      }}
      isDragging={false}
      data-testid={`row-id-${recordId}`}
      data-selectable-id={recordId}
      onClick={onClick}
    >
      <DragDropItemSortableHandleRefContext.Provider value={setHandleElement}>
        <RecordTableRowDraggableContextProvider
          value={NOT_DRAGGING_ROW_CONTEXT_VALUE}
        >
          {children}
        </RecordTableRowDraggableContextProvider>
      </DragDropItemSortableHandleRefContext.Provider>
      {isDefined(recordGroupId) ? (
        <RecordTableRowSortableInRecordGroup
          recordId={recordId}
          recordGroupId={recordGroupId}
          isDragDisabled={isDragDisabled}
          rowElement={rowElement}
          handleElement={handleElement}
        />
      ) : (
        <RecordTableRowSortableWithoutRecordGroup
          recordId={recordId}
          isDragDisabled={isDragDisabled}
          rowElement={rowElement}
          handleElement={handleElement}
        />
      )}
    </RecordTableTr>
  );
};
