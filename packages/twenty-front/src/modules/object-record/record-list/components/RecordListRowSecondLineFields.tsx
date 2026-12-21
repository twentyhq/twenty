import { CoreRecordReferenceFieldsContext } from '@/object-record/record-field/ui/contexts/CoreRecordReferenceFieldsContext';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { RecordListRowField } from '@/object-record/record-list/components/RecordListRowField';
import { RECORD_LIST_ROW_FIELD_MAX_WIDTH } from '@/object-record/record-list/constants/RecordListRowFieldMaxWidth';
import { isRecordListRowFieldDisplayedAsText } from '@/object-record/record-list/utils/isRecordListRowFieldDisplayedAsText';
import { type ColumnDefinition } from '@/object-record/record-table/types/ColumnDefinition';
import { styled } from '@linaria/react';
import { Fragment, useContext } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const TEXT_FIELD_MAX_WIDTH = 200;

const StyledFieldSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
  flex-shrink: 0;
`;

type RecordListRowSecondLineFieldsProps = {
  recordId: string;
  displayedRecordFields: {
    recordField: RecordField;
    fieldDefinition: ColumnDefinition<FieldMetadata>;
  }[];
};

export const RecordListRowSecondLineFields = ({
  recordId,
  displayedRecordFields,
}: RecordListRowSecondLineFieldsProps) => {
  const coreRecordReferenceFields = useContext(
    CoreRecordReferenceFieldsContext,
  );
  const isTextFieldByIndex = displayedRecordFields.map(({ fieldDefinition }) =>
    isRecordListRowFieldDisplayedAsText({
      fieldDefinition,
      coreRecordReferenceFields,
    }),
  );

  return displayedRecordFields.map(
    ({ recordField, fieldDefinition }, index) => {
      const isTextField = isTextFieldByIndex[index];
      const fieldMaxWidth = isTextField
        ? TEXT_FIELD_MAX_WIDTH
        : RECORD_LIST_ROW_FIELD_MAX_WIDTH;
      const isTrailingText =
        isTextField && index === displayedRecordFields.length - 1;

      return (
        <Fragment key={recordField.id}>
          {index > 0 && (
            <StyledFieldSeparator aria-hidden>
              {isTextFieldByIndex[index - 1] && isTextField && '·'}
            </StyledFieldSeparator>
          )}
          <RecordListRowField
            recordId={recordId}
            fieldMetadataItemId={recordField.fieldMetadataItemId}
            fieldDefinition={fieldDefinition}
            maxWidth={isTrailingText ? undefined : fieldMaxWidth}
          />
        </Fragment>
      );
    },
  );
};
