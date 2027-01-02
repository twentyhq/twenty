import { useRecordTableHeaderShouldDisplayBorderBottom } from '@/object-record/record-table/record-table-header/hooks/useRecordTableHeaderShouldDisplayBorderBottom';
import { styled } from '@linaria/react';

import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { RecordTableColumnHead } from '@/object-record/record-table/record-table-header/components/RecordTableColumnHead';
import { RecordTableColumnHeadWithDropdown } from '@/object-record/record-table/record-table-header/components/RecordTableColumnHeadWithDropdown';
import { RecordTableHeaderResizeHandler } from '@/object-record/record-table/record-table-header/components/RecordTableHeaderResizeHandler';

import { RecordTableHeaderCellContainer } from '@/object-record/record-table/record-table-header/components/RecordTableHeaderCellContainer';

import { TABLE_Z_INDEX } from '@/object-record/record-table/constants/TableZIndex';
import { RecordTableHeaderLabelIdentifierCellPlusButton } from '@/object-record/record-table/record-table-header/components/RecordTableHeaderLabelIdentifierCellPlusButton';
import { getVisibleFieldWithLowestPosition } from '@/object-record/record-table/record-table-header/utils/getVisibleFieldWithLowestPosition';
import { isRecordTableColumnHeadersReadOnlyComponentState } from '@/object-record/record-table/states/isRecordTableColumnHeadersReadOnlyComponentState';
import { isRecordTableColumnResizableComponentState } from '@/object-record/record-table/states/isRecordTableColumnResizableComponentState';
import { resizedRecordFieldIdComponentState } from '@/object-record/record-table/states/resizedRecordFieldIdComponentState';
import { getRecordTableColumnFieldWidthClassName } from '@/object-record/record-table/utils/getRecordTableColumnFieldWidthClassName';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { cx } from '@linaria/core';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

const StyledPlusButtonWrapper = styled.div`
  position: absolute;
  right: 0;
  top: 0;
  z-index: ${TABLE_Z_INDEX.headerColumns.headerColumnsSticky};
`;

export const RecordTableHeaderFirstCell = () => {
  const { objectMetadataItem, visibleRecordFields } =
    useRecordTableContextOrThrow();

  const isRecordTableColumnHeadersReadOnly = useAtomComponentStateValue(
    isRecordTableColumnHeadersReadOnlyComponentState,
  );

  const isRecordTableColumnResizable = useAtomComponentStateValue(
    isRecordTableColumnResizableComponentState,
  );

  const [iconIsVisible, setIconIsVisible] = useState(false);

  const recordField = getVisibleFieldWithLowestPosition(visibleRecordFields);

  const resizedRecordFieldId = useAtomComponentStateValue(
    resizedRecordFieldIdComponentState,
  );

  const isResizingAnyColumn = isDefined(resizedRecordFieldId);

  const { shouldDisplayBorderBottom } =
    useRecordTableHeaderShouldDisplayBorderBottom();

  if (!recordField) {
    return <></>;
  }

  return (
    <RecordTableHeaderCellContainer
      className={cx('header-cell', getRecordTableColumnFieldWidthClassName(0))}
      key={recordField.id}
      onMouseEnter={() => setIconIsVisible(true)}
      onMouseLeave={() => setIconIsVisible(false)}
      shouldDisplayBorderBottom={shouldDisplayBorderBottom}
      isResizing={isResizingAnyColumn}
      isReadOnly={isRecordTableColumnHeadersReadOnly}
    >
      {isRecordTableColumnHeadersReadOnly ? (
        <RecordTableColumnHead recordField={recordField} />
      ) : (
        <RecordTableColumnHeadWithDropdown
          recordField={recordField}
          objectMetadataId={objectMetadataItem.id}
        />
      )}
      {iconIsVisible && !isRecordTableColumnHeadersReadOnly && (
        <StyledPlusButtonWrapper>
          <RecordTableHeaderLabelIdentifierCellPlusButton />
        </StyledPlusButtonWrapper>
      )}

      {isRecordTableColumnResizable && (
        <RecordTableHeaderResizeHandler recordFieldIndex={0} position="end" />
      )}
    </RecordTableHeaderCellContainer>
  );
};
