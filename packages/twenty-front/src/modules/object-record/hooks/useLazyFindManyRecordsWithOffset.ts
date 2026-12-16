import { useCallback } from 'react';

import { useFieldMetadataIdsReadByCommandMenuItemRules } from '@/command-menu-item/hooks/useFieldMetadataIdsReadByCommandMenuItemRules';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFindManyRecords';
import { useFindManyRecordsQuery } from '@/object-record/hooks/useFindManyRecordsQuery';
import { useHandleFindManyRecordsError } from '@/object-record/hooks/useHandleFindManyRecordsError';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';

import { useRelevantRecordsGqlFields } from '@/object-record/record-field/hooks/useRelevantRecordsGqlFields';
import { useFindManyRecordIndexTableParams } from '@/object-record/record-index/hooks/useFindManyRecordIndexTableParams';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { canAccessThroughAllRecordsOrRlsPermission } from 'twenty-shared/utils';

type UseLazyFindManyRecordsWithOffsetParams = Pick<
  UseFindManyRecordsParams<ObjectRecord>,
  'objectNameSingular'
>;

export const useLazyFindManyRecordsWithOffset = ({
  objectNameSingular,
}: UseLazyFindManyRecordsWithOffsetParams) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const params = useFindManyRecordIndexTableParams(objectNameSingular);

  const commandMenuItemRuleFieldMetadataIds =
    useFieldMetadataIdsReadByCommandMenuItemRules(objectMetadataItem);

  const recordGqlFields = useRelevantRecordsGqlFields({
    objectMetadataItem,
    additionalFieldMetadataIds: commandMenuItemRuleFieldMetadataIds,
  });

  const apolloCoreClient = useApolloCoreClient();

  const { findManyRecordsQuery, relationsWithArgumentsVariables } =
    useFindManyRecordsQuery({
      objectNameSingular,
      recordGqlFields,
      shouldIncludeTotalCount: false,
    });

  const { handleFindManyRecordsError } = useHandleFindManyRecordsError({
    objectMetadataItem,
  });

  const objectPermissions = useObjectPermissionsForObject(
    objectMetadataItem.id,
  );

  const hasReadPermission = canAccessThroughAllRecordsOrRlsPermission({
    objectRecordsPermissions: objectPermissions,
    operationType: 'read',
  });

  const findManyRecordsLazyWithOffset = useCallback(
    async (limit: number, offset: number) => {
      if (!hasReadPermission) {
        return {
          data: null,
          records: null,
          error: undefined,
        };
      }

      const result =
        await apolloCoreClient.query<RecordGqlOperationFindManyResult>({
          query: findManyRecordsQuery,
          variables: {
            ...params,
            limit,
            offset,
            ...relationsWithArgumentsVariables,
          },
        });

      if (result?.error) {
        handleFindManyRecordsError(result.error);
      }

      const records = getRecordsFromRecordConnection({
        recordConnection: {
          edges: result?.data?.[objectMetadataItem.namePlural]?.edges ?? [],
          pageInfo: {
            hasNextPage: false,
            hasPreviousPage: false,
            startCursor: '',
            endCursor: '',
          },
        },
      });

      return {
        data: result?.data,
        records,
        error: result?.error,
      };
    },
    [
      hasReadPermission,
      apolloCoreClient,
      findManyRecordsQuery,
      params,
      relationsWithArgumentsVariables,
      objectMetadataItem.namePlural,
      handleFindManyRecordsError,
    ],
  );

  return {
    findManyRecordsLazyWithOffset,
  };
};
