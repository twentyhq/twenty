import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { generateRecordOutputSchema } from '@/workflow/workflow-variables/utils/generate/generateRecordOutputSchema';
import { type RecordOutputSchemaV2 } from 'twenty-shared/workflow';
import { DatabaseEventAction } from '~/generated-metadata/graphql';

export const generateRecordEventOutputSchema = (
  objectMetadataItem: EnrichedObjectMetadataItem,
  action: DatabaseEventAction,
): RecordOutputSchemaV2 => {
  const prefix =
    action === DatabaseEventAction.DELETED ||
    action === DatabaseEventAction.DESTROYED
      ? 'properties.before'
      : 'properties.after';

  const { object, fields, ...recordOutputSchema } =
    generateRecordOutputSchema(objectMetadataItem);

  return {
    ...recordOutputSchema,
    object: { ...object, fieldIdName: `${prefix}.id` },
    fields: Object.fromEntries(
      Object.entries(fields).map(([fieldName, field]) => [
        `${prefix}.${fieldName}`,
        field,
      ]),
    ),
  };
};
