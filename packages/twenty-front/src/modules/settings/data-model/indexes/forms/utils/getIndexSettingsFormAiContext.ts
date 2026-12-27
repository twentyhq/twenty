import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';

export const getIndexSettingsFormAiContext = ({
  objectMetadataItem,
  indexableFields,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'fields' | 'indexMetadatas'
  >;
  indexableFields: FieldMetadataItem[];
}) => ({
  object: {
    nameSingular: objectMetadataItem.nameSingular,
    label: objectMetadataItem.labelSingular,
  },
  fieldTypes: indexableFields.map(({ label, type }) => ({ label, type })),
  existingIndexes: objectMetadataItem.indexMetadatas.map(
    ({ indexType, isUnique, indexWhereClause, indexFieldMetadatas }) => ({
      indexType,
      isUnique,
      indexWhereClause,
      fields: [...indexFieldMetadatas]
        .sort((fieldA, fieldB) => fieldA.order - fieldB.order)
        .map(({ fieldMetadataId, subFieldName }) =>
          [
            objectMetadataItem.fields.find(({ id }) => id === fieldMetadataId)
              ?.label,
            subFieldName,
          ]
            .filter(isDefined)
            .join(' > '),
        ),
    }),
  ),
});
