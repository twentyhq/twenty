import { SEARCH_QUERY } from '@/command-menu/graphql/queries/search';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import {
  FormRelationToOneFieldInput,
  type FormRelationToOneFieldInputProps,
} from '@/object-record/record-field/ui/form-types/components/FormRelationToOneFieldInput';
import { useRecordCreationForm } from '@/object-record/record-form/hooks/useRecordCreationForm';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { buildRecordLabelPayload } from '@/object-record/utils/buildRecordLabelPayload';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { getOperationName } from '~/utils/getOperationName';

type RecordFormRelationToOneFieldInputProps = Pick<
  FormRelationToOneFieldInputProps,
  'label' | 'defaultValue' | 'onChange' | 'onClear'
> & {
  relationObjectNameSingular: string;
};

export const RecordFormRelationToOneFieldInput = ({
  label,
  relationObjectNameSingular,
  defaultValue,
  onChange,
  onClear,
}: RecordFormRelationToOneFieldInputProps) => {
  const { objectMetadataItem: relationObjectMetadataItem } =
    useObjectMetadataItem({ objectNameSingular: relationObjectNameSingular });

  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: relationObjectNameSingular,
  });

  const { buildRecordInputFromRLSPredicates } =
    useBuildRecordInputFromRLSPredicates({
      objectMetadataItem: relationObjectMetadataItem,
    });

  const { requestRecordCreation } = useRecordCreationForm();

  const apolloCoreClient = useApolloCoreClient();

  const handleCreate = async (searchInput?: string) => {
    const createdRecord = await requestRecordCreation({
      objectMetadataItem: relationObjectMetadataItem,
      initialDraftRecord: {
        ...buildRecordInputFromRLSPredicates(),
        ...buildRecordLabelPayload({
          searchInput,
          objectMetadataItem: relationObjectMetadataItem,
        }),
      },
      canCreateAnother: false,
      createRecord: async (draftRecord: Partial<ObjectRecord>) => {
        const record = await createOneRecord({ ...draftRecord, id: v4() });

        apolloCoreClient.refetchQueries({
          include: [getOperationName(SEARCH_QUERY) ?? ''],
        });

        return record;
      },
    });

    if (isDefined(createdRecord)) {
      onChange(createdRecord.id);
    }
  };

  return (
    <FormRelationToOneFieldInput
      label={label}
      objectNameSingular={relationObjectNameSingular}
      defaultValue={defaultValue}
      onChange={onChange}
      onClear={onClear}
      onCreate={handleCreate}
    />
  );
};
