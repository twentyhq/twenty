import { useStore } from 'jotai';
import { FieldMetadataType } from 'twenty-shared/types';
import { canAccessThroughAllRecordsOrRlsPermission } from 'twenty-shared/utils';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { objectPermissionsByObjectMetadataIdSelector } from '@/object-metadata/states/objectPermissionsByObjectMetadataIdSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';
import { logError } from '~/utils/logError';

export const useCountRecordsWithSelectOptionValues = () => {
  const apolloCoreClient = useApolloCoreClient();
  const store = useStore();

  const countRecordsWithSelectOptionValues = async ({
    objectMetadataItem,
    fieldMetadataItem,
    optionValues,
  }: {
    objectMetadataItem: EnrichedObjectMetadataItem;
    fieldMetadataItem: Pick<FieldMetadataItem, 'name' | 'type'>;
    optionValues: string[];
  }): Promise<number | undefined> => {
    const objectPermissionsByObjectMetadataId = store.get(
      objectPermissionsByObjectMetadataIdSelector.atom,
    );

    const hasReadPermission = canAccessThroughAllRecordsOrRlsPermission({
      objectRecordsPermissions: getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        objectMetadataItem.id,
      ),
      operationType: 'read',
    });

    if (!hasReadPermission) {
      return undefined;
    }

    const result = await apolloCoreClient
      .query<RecordGqlOperationFindManyResult>({
        query: generateFindManyRecordsQuery({
          objectMetadataItem,
          objectMetadataItems: store.get(objectMetadataItemsSelector.atom),
          recordGqlFields: { id: true },
          objectPermissionsByObjectMetadataId,
        }).query,
        variables: {
          filter: {
            [fieldMetadataItem.name]:
              fieldMetadataItem.type === FieldMetadataType.MULTI_SELECT
                ? { containsAny: optionValues }
                : { in: optionValues },
          },
          limit: 1,
        },
        fetchPolicy: 'network-only',
      })
      .catch((error) => {
        logError(error);

        return undefined;
      });

    return result?.data?.[objectMetadataItem.namePlural]?.totalCount;
  };

  return { countRecordsWithSelectOptionValues };
};
