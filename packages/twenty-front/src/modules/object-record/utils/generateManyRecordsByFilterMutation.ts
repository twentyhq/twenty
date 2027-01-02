import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import gql from 'graphql-tag';
import { capitalize } from 'twenty-shared/utils';

export const generateManyRecordsByFilterMutation = ({
  objectMetadataItem,
  operationName,
  mutationResponseField,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'namePlural'
  >;
  operationName: 'DeleteMany' | 'DestroyMany' | 'RestoreMany';
  mutationResponseField: string;
}) => gql`
  mutation ${operationName}${capitalize(objectMetadataItem.namePlural)}($filter: ${capitalize(
    objectMetadataItem.nameSingular,
  )}FilterInput!) {
    ${mutationResponseField}(filter: $filter) {
      id
    }
  }
`;
