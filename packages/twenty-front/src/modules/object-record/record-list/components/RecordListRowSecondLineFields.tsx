import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { RecordListRowField } from '@/object-record/record-list/components/RecordListRowField';
import { isRecordListRowFieldDisplayedAsText } from '@/object-record/record-list/utils/isRecordListRowFieldDisplayedAsText';
import { type ColumnDefinition } from '@/object-record/record-table/types/ColumnDefinition';
import { styled } from '@linaria/react';
import { Fragment } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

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
  displayedFieldMaxWidth: number;
};

export const RecordListRowSecondLineFields = ({
  recordId,
  displayedRecordFields,
  displayedFieldMaxWidth,
}: RecordListRowSecondLineFieldsProps) => (
  <>
    {displayedRecordFields.map(({ recordField, fieldDefinition }, index) => (
      <Fragment key={recordField.id}>
        {index > 0 && (
          <StyledFieldSeparator aria-hidden>
            {isRecordListRowFieldDisplayedAsText(
              displayedRecordFields[index - 1].fieldDefinition,
            ) &&
              isRecordListRowFieldDisplayedAsText(fieldDefinition) &&
              '·'}
          </StyledFieldSeparator>
        )}
        <RecordListRowField
          recordId={recordId}
          fieldMetadataItemId={recordField.fieldMetadataItemId}
          fieldDefinition={fieldDefinition}
          maxWidth={displayedFieldMaxWidth}
        />
      </Fragment>
    ))}
  </>
);
