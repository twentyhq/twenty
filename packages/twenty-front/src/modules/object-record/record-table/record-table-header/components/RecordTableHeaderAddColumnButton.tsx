import { useRecordTableHeaderShouldDisplayBorderBottom } from '@/object-record/record-table/record-table-header/hooks/useRecordTableHeaderShouldDisplayBorderBottom';
import { styled } from '@linaria/react';

import { HIDDEN_TABLE_COLUMN_DROPDOWN_ID } from '@/object-record/record-table/constants/HiddenTableColumnDropdownId';
import { RECORD_TABLE_COLUMN_ADD_COLUMN_BUTTON_WIDTH } from '@/object-record/record-table/constants/RecordTableColumnAddColumnButtonWidth';
import { RECORD_TABLE_COLUMN_ADD_COLUMN_BUTTON_WIDTH_CLASS_NAME } from '@/object-record/record-table/constants/RecordTableColumnAddColumnButtonWidthClassName';
import { RECORD_TABLE_ROW_HEIGHT } from '@/object-record/record-table/constants/RecordTableRowHeight';
import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { RecordTableHeaderPlusButtonContent } from '@/object-record/record-table/record-table-header/components/RecordTableHeaderPlusButtonContent';
import { RecordTableHeaderResizeHandler } from '@/object-record/record-table/record-table-header/components/RecordTableHeaderResizeHandler';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { cx } from '@linaria/core';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconPlus } from 'twenty-ui/icon';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

const StyledPlusIconHeaderCell = styled.div<{
  shouldDisplayBorderBottom: boolean;
}>`
  background-color: ${themeCssVariables.background.primary};
  border-bottom: ${({ shouldDisplayBorderBottom }) =>
    shouldDisplayBorderBottom
      ? `1px solid ${themeCssVariables.border.color.light}`
      : 'none'};

  color: ${themeCssVariables.font.color.tertiary};

  cursor: pointer;

  height: ${RECORD_TABLE_ROW_HEIGHT}px;

  max-height: ${RECORD_TABLE_ROW_HEIGHT}px;

  width: ${RECORD_TABLE_COLUMN_ADD_COLUMN_BUTTON_WIDTH}px;
  z-index: 1;

  @media (hover: hover) {
    &:hover {
      background: ${themeCssVariables.background.secondary};
    }
  }
`;

const StyledPlusIconContainer = styled.div`
  align-items: center;
  display: flex;
  height: ${RECORD_TABLE_ROW_HEIGHT}px;
  justify-content: center;
  width: 100%;
`;

const StyledDropdownContainer = styled.div`
  cursor: pointer;
  width: 100%;
`;

export const RecordTableHeaderAddColumnButton = () => {
  const { t } = useLingui();
  const theme = useTheme();

  const { shouldDisplayBorderBottom } =
    useRecordTableHeaderShouldDisplayBorderBottom();

  const { visibleRecordFields, recordTableId } = useRecordTableContextOrThrow();

  return (
    <StyledPlusIconHeaderCell
      shouldDisplayBorderBottom={shouldDisplayBorderBottom}
      className={cx(
        'header-cell',
        RECORD_TABLE_COLUMN_ADD_COLUMN_BUTTON_WIDTH_CLASS_NAME,
      )}
    >
      <RecordTableHeaderResizeHandler
        recordFieldIndex={visibleRecordFields.length}
        position="start"
      />
      <StyledDropdownContainer>
        <DropdownRoot
          dropdownId={`${HIDDEN_TABLE_COLUMN_DROPDOWN_ID}-${recordTableId}`}
          type="picker"
        >
          <Dropdown.Trigger
            render={<StyledPlusIconContainer />}
            nativeButton={false}
            aria-label={t`Add column`}
          >
            <IconPlus size={theme.icon.size.md} />
          </Dropdown.Trigger>
          <DropdownContent
            align="start"
            width={GenericDropdownContentWidth.ExtraLarge}
          >
            <RecordTableHeaderPlusButtonContent />
          </DropdownContent>
        </DropdownRoot>
      </StyledDropdownContainer>
    </StyledPlusIconHeaderCell>
  );
};
