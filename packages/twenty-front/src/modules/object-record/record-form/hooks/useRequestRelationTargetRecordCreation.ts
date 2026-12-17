import { SEARCH_QUERY } from '@/command-menu/graphql/queries/search';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useRecordCreationForm } from '@/object-record/record-form/hooks/useRecordCreationForm';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { buildRecordLabelPayload } from '@/object-record/utils/buildRecordLabelPayload';
import { getOperationName } from '~/utils/getOperationName';

type UseRequestRelationTargetRecordCreationProps = {
  relationObjectMetadataItem: EnrichedObjectMetadataItem;
};

type RelationTargetRecordCreationRequest = {
  searchInput?: string;
  additionalDraftRecord?: Partial<ObjectRecord>;
  canCreateAnother: boolean;
  canStackOnSameObjectForm?: boolean;
  createRecord: (draftRecord: Partial<ObjectRecord>) => Promise<ObjectRecord>;
};

export const useRequestRelationTargetRecordCreation = ({
  relationObjectMetadataItem,
}: UseRequestRelationTargetRecordCreationProps) => {
  const { buildRecordInputFromRLSPredicates } =
    useBuildRecordInputFromRLSPredicates({
      objectMetadataItem: relationObjectMetadataItem,
    });

  const { requestRecordCreation } = useRecordCreationForm();

  const apolloCoreClient = useApolloCoreClient();

  const requestRelationTargetRecordCreation = ({
    searchInput,
    additionalDraftRecord,
    canCreateAnother,
    canStackOnSameObjectForm,
    createRecord,
  }: RelationTargetRecordCreationRequest) =>
    requestRecordCreation({
      objectMetadataItem: relationObjectMetadataItem,
      initialDraftRecord: {
        ...buildRecordInputFromRLSPredicates(),
        ...buildRecordLabelPayload({
          searchInput,
          objectMetadataItem: relationObjectMetadataItem,
        }),
        ...additionalDraftRecord,
      },
      canCreateAnother,
      canStackOnSameObjectForm,
      createRecord: async (draftRecord) => {
        const createdRecord = await createRecord(draftRecord);

        apolloCoreClient.refetchQueries({
          include: [getOperationName(SEARCH_QUERY) ?? ''],
        });

        return createdRecord;
      },
    });

  return { requestRelationTargetRecordCreation };
};
