import { gql } from '@apollo/client';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { mapObjectMetadataToGraphQLQuery } from '@/object-metadata/utils/mapObjectMetadataToGraphQLQuery';
import {
  type ObjectRecordsPermissions,
  type RecordGqlFields,
} from 'twenty-shared/types';
import { capitalize } from 'twenty-shared/utils';

export const generateGroupByRecordsQuery = ({
  objectMetadataItem,
  objectMetadataItems,
  recordGqlFields,
  computeReferences,
  objectPermissionsByObjectMetadataId,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  recordGqlFields?: RecordGqlFields;
  computeReferences?: boolean;
  objectPermissionsByObjectMetadataId: Record<string, ObjectRecordsPermissions>;
}) => gql`
query GroupBy${capitalize(
  objectMetadataItem.namePlural,
)}($groupBy: [${capitalize(
  objectMetadataItem.nameSingular,
)}GroupByInput!]!, $filter: ${capitalize(
  objectMetadataItem.nameSingular,
)}FilterInput, $orderBy: [${capitalize(
  objectMetadataItem.nameSingular,
)}OrderByWithGroupByInput!], $orderByForRecords: [${capitalize(
  objectMetadataItem.nameSingular,
)}OrderByInput], $offsetForRecords: Int, $viewId: UUID) {
  ${objectMetadataItem.namePlural}GroupBy(
    groupBy: $groupBy
    filter: $filter
    orderBy: $orderBy
    orderByForRecords: $orderByForRecords
    offsetForRecords: $offsetForRecords
    viewId: $viewId
  ) {
    edges {
      node ${mapObjectMetadataToGraphQLQuery({
        objectMetadataItems,
        objectMetadataItem,
        recordGqlFields,
        computeReferences,
        objectPermissionsByObjectMetadataId,
      })}
      cursor
    }
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
    totalCount
    groupByDimensionValues
  }
}
`;
