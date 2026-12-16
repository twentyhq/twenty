import { isDefined } from 'twenty-shared/utils';

import { type CoreRecordReferenceField } from '@/object-record/record-field/ui/types/CoreRecordReferenceField';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getMatchingCoreRecordReferenceFields } from '@/object-record/record-field/ui/utils/getMatchingCoreRecordReferenceFields';

export const hasCoreRecordReferenceEmptyDisplay = ({
  fieldDefinition,
  coreRecordReferenceFields,
}: {
  fieldDefinition: Pick<FieldDefinition<FieldMetadata>, 'metadata'>;
  coreRecordReferenceFields: CoreRecordReferenceField[];
}) =>
  getMatchingCoreRecordReferenceFields({
    coreRecordReferenceFields,
    objectNameSingular: fieldDefinition.metadata.objectMetadataNameSingular,
    fieldNames: [fieldDefinition.metadata.fieldName],
  }).some(({ EmptyCoreRecordDisplay }) => isDefined(EmptyCoreRecordDisplay));
