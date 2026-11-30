import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRichText } from '@/object-record/record-field/ui/types/guards/isFieldRichText';

// the server keeps the sub-fields an update leaves out, but rebuilds rich text from its markdown alone
export const getProposedRecordFieldValue = ({
  fieldDefinition,
  proposedValue,
  currentValue,
}: {
  fieldDefinition?: Pick<FieldDefinition<FieldMetadata>, 'type'>;
  proposedValue: unknown;
  currentValue: unknown;
}) => {
  const isPartialCompositeValue =
    isDefined(fieldDefinition) &&
    isCompositeFieldType(fieldDefinition.type) &&
    !isFieldRichText(fieldDefinition) &&
    isPlainObject(proposedValue) &&
    isPlainObject(currentValue);

  return isPartialCompositeValue
    ? { ...currentValue, ...proposedValue }
    : proposedValue;
};
