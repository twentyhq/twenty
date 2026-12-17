import { SEARCH_QUERY } from '@/command-menu/graphql/queries/search';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { useRecordCreationForm } from '@/object-record/record-form/hooks/useRecordCreationForm';
import { buildRecordLabelPayload } from '@/object-record/utils/buildRecordLabelPayload';
import { v4 } from 'uuid';
import { getOperationName } from '~/utils/getOperationName';

type UseCreateRelationTargetRecordWithFormProps = {
  relationObjectMetadataItem: EnrichedObjectMetadataItem;
};

export const useCreateRelationTargetRecordWithForm = ({
  relationObjectMetadataItem,
}: UseCreateRelationTargetRecordWithFormProps) => {
  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: relationObjectMetadataItem.nameSingular,
  });

  const { buildRecordInputFromRLSPredicates } =
    useBuildRecordInputFromRLSPredicates({
      objectMetadataItem: relationObjectMetadataItem,
    });

  const { requestRecordCreation } = useRecordCreationForm();

  const apolloCoreClient = useApolloCoreClient();

  const createRelationTargetRecordWithForm = (searchInput?: string) =>
    requestRecordCreation({
      objectMetadataItem: relationObjectMetadataItem,
      initialDraftRecord: {
        ...buildRecordInputFromRLSPredicates(),
        ...buildRecordLabelPayload({
          searchInput,
          objectMetadataItem: relationObjectMetadataItem,
        }),
      },
      canCreateAnother: false,
      canStackOnSameObjectForm: true,
      createRecord: async (draftRecord) => {
        const createdRecord = await createOneRecord({
          ...draftRecord,
          id: v4(),
        });

        apolloCoreClient.refetchQueries({
          include: [getOperationName(SEARCH_QUERY) ?? ''],
        });

        return createdRecord;
      },
    });

  return { createRelationTargetRecordWithForm };
};
