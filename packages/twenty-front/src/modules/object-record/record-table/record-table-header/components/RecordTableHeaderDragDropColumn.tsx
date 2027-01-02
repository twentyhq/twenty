import { useRecordTableHeaderShouldDisplayBorderBottom } from '@/object-record/record-table/record-table-header/hooks/useRecordTableHeaderShouldDisplayBorderBottom';
import { RECORD_TABLE_COLUMN_DRAG_AND_DROP_WIDTH } from '@/object-record/record-table/constants/RecordTableColumnDragAndDropWidth';
import { RECORD_TABLE_COLUMN_DRAG_AND_DROP_WIDTH_CLASS_NAME } from '@/object-record/record-table/constants/RecordTableColumnDragAndDropWidthClassName';
import { RECORD_TABLE_ROW_HEIGHT } from '@/object-record/record-table/constants/RecordTableRowHeight';
import { styled } from '@linaria/react';
import { cx } from '@linaria/core';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

const StyledDragDropHeaderCell = styled.div<{
  shouldDisplayBorderBottom: boolean;
  backgroundColor: string;
}>`
  background-color: ${({ backgroundColor }) => backgroundColor};
  border-bottom: ${({ shouldDisplayBorderBottom }) =>
    shouldDisplayBorderBottom
      ? `1px solid ${themeCssVariables.background.primary}`
      : 'none'};
  cursor: pointer;
  max-height: ${RECORD_TABLE_ROW_HEIGHT}px;
  max-width: ${RECORD_TABLE_COLUMN_DRAG_AND_DROP_WIDTH}px;
  min-height: ${RECORD_TABLE_ROW_HEIGHT}px;

  min-width: ${RECORD_TABLE_COLUMN_DRAG_AND_DROP_WIDTH}px;

  width: ${RECORD_TABLE_COLUMN_DRAG_AND_DROP_WIDTH}px;
`;

export const RecordTableHeaderDragDropColumn = () => {
  const theme = useTheme();

  const { shouldDisplayBorderBottom } =
    useRecordTableHeaderShouldDisplayBorderBottom();

  return (
    <StyledDragDropHeaderCell
      className={cx(
        'header-cell',
        RECORD_TABLE_COLUMN_DRAG_AND_DROP_WIDTH_CLASS_NAME,
      )}
      backgroundColor={theme.background.primary}
      shouldDisplayBorderBottom={shouldDisplayBorderBottom}
    />
  );
};
