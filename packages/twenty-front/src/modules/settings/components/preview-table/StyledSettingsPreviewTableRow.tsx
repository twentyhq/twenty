import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { RECORD_TABLE_ROW_HEIGHT } from '@/object-record/record-table/constants/RecordTableRowHeight';

export const StyledSettingsPreviewTableRow = styled.div<{
  isSelected: boolean;
  columnCount: number;
}>`
  background: ${({ isSelected }) =>
    isSelected ? themeCssVariables.accent.quaternary : 'transparent'};
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: grid;
  flex-shrink: 0;
  grid-template-columns: ${({ columnCount }) =>
    `${themeCssVariables.spacing[10]} repeat(${columnCount}, minmax(0, 1fr))`};
  height: ${RECORD_TABLE_ROW_HEIGHT}px;

  &:last-child {
    border-bottom: none;
  }
`;
