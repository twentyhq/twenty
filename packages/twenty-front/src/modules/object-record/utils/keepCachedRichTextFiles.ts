import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldRichTextValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const keepCachedRichTextFiles = ({
  objectMetadataItem,
  record,
  cachedRecord,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  record: Partial<ObjectRecord>;
  cachedRecord: ObjectRecord | null;
}): Partial<ObjectRecord> => {
  const richTextFieldNames = objectMetadataItem.fields
    .filter(
      ({ name, type }) =>
        type === FieldMetadataType.RICH_TEXT && isDefined(record[name]),
    )
    .map(({ name }) => name);

  return {
    ...record,
    ...Object.fromEntries(
      richTextFieldNames.map((fieldName) => {
        const richTextValue: FieldRichTextValue = record[fieldName];
        const cachedRichTextValue: FieldRichTextValue | null | undefined =
          cachedRecord?.[fieldName];

        return [
          fieldName,
          { ...richTextValue, files: cachedRichTextValue?.files ?? null },
        ];
      }),
    ),
  };
};
