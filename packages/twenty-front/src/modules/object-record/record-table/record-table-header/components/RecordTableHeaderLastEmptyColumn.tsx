import { useRecordTableHeaderShouldDisplayBorderBottom } from '@/object-record/record-table/record-table-header/hooks/useRecordTableHeaderShouldDisplayBorderBottom';
import { RECORD_TABLE_COLUMN_LAST_EMPTY_COLUMN_WIDTH_CLASS_NAME } from '@/object-record/record-table/constants/RecordTableColumnLastEmptyColumnWidthClassName';
import { RECORD_TABLE_ROW_HEIGHT } from '@/object-record/record-table/constants/RecordTableRowHeight';
import { styled } from '@linaria/react';
import { cx } from '@linaria/core';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledLastColumnHeader = styled.div<{
  shouldDisplayBorderBottom: boolean;
}>`
  background-color: ${themeCssVariables.background.primary};

  border-bottom: ${({ shouldDisplayBorderBottom }) =>
    shouldDisplayBorderBottom
      ? `1px solid ${themeCssVariables.border.color.light}`
      : 'none'};
  border-left: none !important;
  color: ${themeCssVariables.font.color.tertiary};

  cursor: pointer;

  height: ${RECORD_TABLE_ROW_HEIGHT}px;
  max-height: ${RECORD_TABLE_ROW_HEIGHT}px;
`;

export const RecordTableHeaderLastEmptyColumn = () => {
  const { shouldDisplayBorderBottom } =
    useRecordTableHeaderShouldDisplayBorderBottom();

  return (
    <StyledLastColumnHeader
      shouldDisplayBorderBottom={shouldDisplayBorderBottom}
      className={cx(
        'header-cell',
        RECORD_TABLE_COLUMN_LAST_EMPTY_COLUMN_WIDTH_CLASS_NAME,
      )}
    />
  );
};
