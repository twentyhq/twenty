import { type RecordGqlFields } from 'twenty-shared/types';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useFindOneRecordQuery } from '@/object-record/hooks/useFindOneRecordQuery';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

export const useUpsertFindOneRecordQueryInCache = ({
  objectMetadataItem,
  recordGqlFields,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordGqlFields: RecordGqlFields;
}) => {
  const apolloCoreClient = useApolloCoreClient();

  const { findOneRecordQuery } = useFindOneRecordQuery({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFields,
  });

  const upsertFindOneRecordQueryInCache = <
    T extends ObjectRecord = ObjectRecord,
  >({
    objectRecordId,
    objectRecordToOverwrite,
  }: {
    objectRecordId: string;
    objectRecordToOverwrite: T;
  }) => {
    apolloCoreClient.writeQuery({
      query: findOneRecordQuery,
      variables: { objectRecordId },
      data: {
        [objectMetadataItem.nameSingular]: objectRecordToOverwrite,
      },
    });
  };

  return {
    upsertFindOneRecordQueryInCache,
  };
};
