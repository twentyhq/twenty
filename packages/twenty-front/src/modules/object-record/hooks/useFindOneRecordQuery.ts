import gql from 'graphql-tag';
import { useMemo } from 'react';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { mapObjectMetadataToGraphQLQuery } from '@/object-metadata/utils/mapObjectMetadataToGraphQLQuery';
import { type RecordGqlFields } from 'twenty-shared/types';
import { EMPTY_QUERY } from '@/object-record/constants/EmptyQuery';
import { generateDepthRecordGqlFieldsFromObject } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromObject';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { capitalize, isDefined } from 'twenty-shared/utils';

export const useFindOneRecordQuery = ({
  objectNameSingular,
  recordGqlFields,
  defaultDepth = 0,
  withSoftDeleted = false,
  skip = false,
}: {
  objectNameSingular: string;
  recordGqlFields?: RecordGqlFields;
  defaultDepth?: 0 | 1;
  withSoftDeleted?: boolean;
  skip?: boolean;
}) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();

  const findOneRecordQuery = useMemo(() => {
    if (skip) {
      return EMPTY_QUERY;
    }

    const fields =
      !isDefined(recordGqlFields) && defaultDepth === 1
        ? generateDepthRecordGqlFieldsFromObject({
            objectMetadataItem,
            objectMetadataItems,
            depth: defaultDepth,
          })
        : recordGqlFields;

    return gql`
      query FindOne${capitalize(
        objectMetadataItem.nameSingular,
      )}($objectRecordId: UUID!) {
        ${objectMetadataItem.nameSingular}(filter: {
        ${
          withSoftDeleted
            ? `
          or: [
            { deletedAt: { is: NULL } },
            { deletedAt: { is: NOT_NULL } }
          ],
        `
            : ''
        }
          id: {
            eq: $objectRecordId
          }
        })${mapObjectMetadataToGraphQLQuery({
          objectMetadataItems,
          objectMetadataItem,
          recordGqlFields: fields,
          objectPermissionsByObjectMetadataId,
        })}
      },
  `;
  }, [
    skip,
    defaultDepth,
    objectMetadataItem,
    objectMetadataItems,
    recordGqlFields,
    withSoftDeleted,
    objectPermissionsByObjectMetadataId,
  ]);

  return {
    findOneRecordQuery,
  };
};
