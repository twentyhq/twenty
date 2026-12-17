import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useRecordCreationForm } from '@/object-record/record-form/hooks/useRecordCreationForm';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { buildRecordLabelPayload } from '@/object-record/utils/buildRecordLabelPayload';

type UseRequestRelationTargetRecordCreationProps = {
  relationObjectMetadataItem: EnrichedObjectMetadataItem;
};

type RelationTargetRecordCreationRequest = {
  searchInput?: string;
  additionalDraftRecord?: Partial<ObjectRecord>;
  canCreateAnother: boolean;
  isRequestedFromCreationForm?: boolean;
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

  const requestRelationTargetRecordCreation = ({
    searchInput,
    additionalDraftRecord,
    canCreateAnother,
    isRequestedFromCreationForm,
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
      isRequestedFromCreationForm,
      createRecord,
    });

  return { requestRelationTargetRecordCreation };
};
