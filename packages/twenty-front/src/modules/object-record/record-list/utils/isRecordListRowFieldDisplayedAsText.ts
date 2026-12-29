import { type CoreRecordReferenceField } from '@/object-record/record-field/ui/types/CoreRecordReferenceField';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getMatchingCoreRecordReferenceFields } from '@/object-record/record-field/ui/utils/getMatchingCoreRecordReferenceFields';
import { isNonEmptyArray } from 'twenty-shared/utils';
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

export const isRecordListRowFieldDisplayedAsText = ({
  fieldDefinition,
  coreRecordReferenceFields,
}: {
  fieldDefinition: Pick<FieldDefinition<FieldMetadata>, 'type' | 'metadata'>;
  coreRecordReferenceFields: CoreRecordReferenceField[];
}) =>
  FIELD_TYPES_DISPLAYED_AS_TEXT.has(fieldDefinition.type) &&
  !isNonEmptyArray(
    getMatchingCoreRecordReferenceFields({
      coreRecordReferenceFields,
      objectNameSingular: fieldDefinition.metadata.objectMetadataNameSingular,
      fieldNames: [fieldDefinition.metadata.fieldName],
    }),
  );
