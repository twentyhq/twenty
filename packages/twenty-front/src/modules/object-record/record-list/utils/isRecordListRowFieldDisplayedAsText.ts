import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const FIELD_TYPES_DISPLAYED_AS_TEXT = new Set<FieldMetadataType>([
  FieldMetadataType.ADDRESS,
  FieldMetadataType.CURRENCY,
  FieldMetadataType.DATE,
  FieldMetadataType.DATE_TIME,
  FieldMetadataType.FULL_NAME,
  FieldMetadataType.NUMBER,
  FieldMetadataType.RICH_TEXT,
  FieldMetadataType.TEXT,
  FieldMetadataType.UUID,
]);

export const isRecordListRowFieldDisplayedAsText = (
  fieldDefinition: Pick<FieldDefinition<FieldMetadata>, 'type'>,
) => FIELD_TYPES_DISPLAYED_AS_TEXT.has(fieldDefinition.type);
