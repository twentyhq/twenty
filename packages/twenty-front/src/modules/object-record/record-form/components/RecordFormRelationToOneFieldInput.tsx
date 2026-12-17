import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import {
  FormSingleRecordPicker,
  type FormSingleRecordPickerProps,
} from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { useRecordCreationForm } from '@/object-record/record-form/hooks/useRecordCreationForm';
import { buildRecordLabelPayload } from '@/object-record/utils/buildRecordLabelPayload';
import { isDefined } from 'twenty-shared/utils';

type RecordFormRelationToOneFieldInputProps = Pick<
  FormSingleRecordPickerProps,
  'label' | 'defaultValue' | 'onChange' | 'onClear'
> & {
  relationObjectMetadataNameSingular: string;
};

export const RecordFormRelationToOneFieldInput = ({
  label,
  relationObjectMetadataNameSingular,
  defaultValue,
  onChange,
  onClear,
}: RecordFormRelationToOneFieldInputProps) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular: relationObjectMetadataNameSingular,
  });

  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: relationObjectMetadataNameSingular,
  });

  const { buildRecordInputFromRLSPredicates } =
    useBuildRecordInputFromRLSPredicates({ objectMetadataItem });

  const { requestRecordCreation } = useRecordCreationForm();

  const handleCreate = async (searchInput?: string) => {
    const createdRecord = await requestRecordCreation({
      objectMetadataItem,
      initialDraftRecord: {
        ...buildRecordInputFromRLSPredicates(),
        ...buildRecordLabelPayload({ searchInput, objectMetadataItem }),
      },
      canCreateAnother: false,
      isRequestedFromCreationForm: true,
      createRecord: createOneRecord,
    });

    if (isDefined(createdRecord)) {
      onChange(createdRecord.id);
    }
  };

  return (
    <FormSingleRecordPicker
      label={label}
      objectNameSingulars={[relationObjectMetadataNameSingular]}
      defaultValue={defaultValue}
      onChange={onChange}
      onClear={onClear}
      onCreate={handleCreate}
    />
  );
};
