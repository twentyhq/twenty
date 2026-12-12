import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { FieldMetadataType } from '~/generated-metadata/graphql';

// the server keeps the sub-fields an update leaves out only for these; it rebuilds the others from what was sent
const PARTIALLY_UPDATED_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.FULL_NAME,
  FieldMetadataType.ADDRESS,
  FieldMetadataType.CURRENCY,
];

export const getProposedRecordFieldValue = ({
  fieldDefinition,
  proposedValue,
  currentValue,
}: {
  fieldDefinition?: Pick<FieldDefinition<FieldMetadata>, 'type'>;
  proposedValue: unknown;
  currentValue: unknown;
}) => {
  const isPartialUpdate =
    isDefined(fieldDefinition) &&
    PARTIALLY_UPDATED_FIELD_TYPES.includes(fieldDefinition.type) &&
    isPlainObject(proposedValue) &&
    isPlainObject(currentValue);

  return isPartialUpdate
    ? { ...currentValue, ...proposedValue }
    : proposedValue;
};
