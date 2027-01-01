import { useRecordTableHeaderShouldDisplayBorderBottom } from '@/object-record/record-table/record-table-header/hooks/useRecordTableHeaderShouldDisplayBorderBottom';
import { type RecordField } from '@/object-record/record-field/types/RecordField';

import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { RecordTableColumnHead } from '@/object-record/record-table/record-table-header/components/RecordTableColumnHead';
import { RecordTableColumnHeadWithDropdown } from '@/object-record/record-table/record-table-header/components/RecordTableColumnHeadWithDropdown';
import { RecordTableHeaderCellContainer } from '@/object-record/record-table/record-table-header/components/RecordTableHeaderCellContainer';
import { RecordTableHeaderResizeHandler } from '@/object-record/record-table/record-table-header/components/RecordTableHeaderResizeHandler';
import { DragDropItemSortableHandle } from '@/ui/utilities/drag-and-drop/components/DragDropItemSortableHandle';
import { isRecordTableColumnHeadersReadOnlyComponentState } from '@/object-record/record-table/states/isRecordTableColumnHeadersReadOnlyComponentState';
import { isRecordTableColumnResizableComponentState } from '@/object-record/record-table/states/isRecordTableColumnResizableComponentState';
import { resizedRecordFieldIdComponentState } from '@/object-record/record-table/states/resizedRecordFieldIdComponentState';
import { getRecordTableColumnFieldWidthClassName } from '@/object-record/record-table/utils/getRecordTableColumnFieldWidthClassName';
import { useDisableDragSelectOnPointerDown } from '@/ui/utilities/drag-select/hooks/useDisableDragSelectOnPointerDown';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { cx } from '@linaria/core';
import { isDefined } from 'twenty-shared/utils';

type RecordTableHeaderCellProps = {
  recordField: RecordField;
  recordFieldIndex: number;
};

export const RecordTableHeaderCell = ({
  recordField,
  recordFieldIndex,
}: RecordTableHeaderCellProps) => {
  const { objectMetadataItem } = useRecordTableContextOrThrow();

  const {
    onPointerCancel: handlePointerCancel,
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
  } = useDisableDragSelectOnPointerDown();

  const isRecordTableColumnHeadersReadOnly = useAtomComponentStateValue(
    isRecordTableColumnHeadersReadOnlyComponentState,
  );

  const isRecordTableColumnResizable = useAtomComponentStateValue(
    isRecordTableColumnResizableComponentState,
  );

  const resizedRecordFieldId = useAtomComponentStateValue(
    resizedRecordFieldIdComponentState,
  );

  const isResizingAnyColumn = isDefined(resizedRecordFieldId);

  const { shouldDisplayBorderBottom } =
    useRecordTableHeaderShouldDisplayBorderBottom();

  return (
    <RecordTableHeaderCellContainer
      className={cx(
        'header-cell',
        getRecordTableColumnFieldWidthClassName(recordFieldIndex),
      )}
      key={recordField.id}
      onPointerCancel={handlePointerCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      shouldDisplayBorderBottom={shouldDisplayBorderBottom}
      isResizing={isResizingAnyColumn}
      isReadOnly={isRecordTableColumnHeadersReadOnly}
    >
      {isRecordTableColumnResizable && (
        <RecordTableHeaderResizeHandler
          recordFieldIndex={recordFieldIndex}
          position="start"
        />
      )}
      <DragDropItemSortableHandle disabled={isRecordTableColumnHeadersReadOnly}>
        {isRecordTableColumnHeadersReadOnly ? (
          <RecordTableColumnHead recordField={recordField} />
        ) : (
          <RecordTableColumnHeadWithDropdown
            recordField={recordField}
            objectMetadataId={objectMetadataItem.id}
          />
        )}
      </DragDropItemSortableHandle>
      {isRecordTableColumnResizable && (
        <RecordTableHeaderResizeHandler
          recordFieldIndex={recordFieldIndex}
          position="end"
        />
      )}
    </RecordTableHeaderCellContainer>
  );
};
