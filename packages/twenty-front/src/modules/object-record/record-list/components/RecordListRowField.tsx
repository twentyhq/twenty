import { FieldDisplay } from '@/object-record/record-field/ui/components/FieldDisplay';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RECORD_LIST_ROW_FIELD_MIN_WIDTH } from '@/object-record/record-list/constants/RecordListRowFieldMinWidth';
import { RECORD_LIST_ROW_INPUT_ID_PREFIX } from '@/object-record/record-list/constants/RecordListRowInputIdPrefix';
import { type ColumnDefinition } from '@/object-record/record-table/types/ColumnDefinition';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { Tooltip } from 'twenty-ui/primitives/surfaces';

// Shrinkable so a long record label narrows fields instead of clipping them off the left edge.
const StyledFieldContainer = styled.div<{ $fill: boolean }>`
  align-items: center;
  display: flex;
  flex: ${({ $fill }) =>
    $fill ? `1 0 ${RECORD_LIST_ROW_FIELD_MIN_WIDTH}px` : '0 1 auto'};
  min-width: 0;
  overflow: hidden;

  & > * {
    pointer-events: none;
  }
`;

type RecordListRowFieldProps = {
  recordId: string;
  fieldMetadataItemId: string;
  fieldDefinition: ColumnDefinition<FieldMetadata>;
  maxWidth?: number;
};

export const RecordListRowField = ({
  recordId,
  fieldMetadataItemId,
  fieldDefinition,
  maxWidth,
}: RecordListRowFieldProps) => {
  return (
    <Tooltip.Trigger
      payload={fieldMetadataItemId}
      delay={TooltipDelay.shortDelay}
      render={
        <StyledFieldContainer
          $fill={!isDefined(maxWidth)}
          style={{ maxWidth }}
        />
      }
    >
      <FieldContext.Provider
        value={{
          recordId,
          maxWidth,
          isLabelIdentifier: false,
          displayedMaxRows: 1,
          isRecordFieldReadOnly: true,
          fieldDefinition,
          isDisplayModeFixHeight: true,
          disableChipClick: true,
          triggerEvent: 'CLICK',
        }}
      >
        <RecordFieldComponentInstanceContext.Provider
          value={{
            instanceId: getRecordFieldInputInstanceId({
              recordId,
              fieldName: fieldDefinition.metadata.fieldName,
              prefix: RECORD_LIST_ROW_INPUT_ID_PREFIX,
            }),
          }}
        >
          <FieldDisplay />
        </RecordFieldComponentInstanceContext.Provider>
      </FieldContext.Provider>
    </Tooltip.Trigger>
  );
};
