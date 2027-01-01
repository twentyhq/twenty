import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { buildIdentifierGqlFields } from '@/object-record/graphql/record-gql-fields/utils/buildIdentifierGqlFields';
import { type RecordGqlOperationSignature } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const getRelationFilterRecordsOperationSignatures = ({
  targetObjectMetadataItems,
  selectedRecordIds,
}: {
  targetObjectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    | 'nameSingular'
    | 'fields'
    | 'labelIdentifierFieldMetadataId'
    | 'imageIdentifierFieldMetadataId'
  >[];
  selectedRecordIds: string[];
}): RecordGqlOperationSignature[] => {
  if (!isNonEmptyArray(selectedRecordIds)) {
    return [];
  }

  return targetObjectMetadataItems.map((targetObjectMetadataItem) => ({
    objectNameSingular: targetObjectMetadataItem.nameSingular,
    variables: { filter: { id: { in: selectedRecordIds } } },
    fields: buildIdentifierGqlFields(targetObjectMetadataItem),
  }));
};
