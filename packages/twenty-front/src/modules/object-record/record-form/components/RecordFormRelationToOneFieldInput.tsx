import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { type FieldRelationToOneValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRelationManyToOneValue } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOneValue';
import { useCreateRelationTargetRecordWithForm } from '@/object-record/record-form/hooks/useCreateRelationTargetRecordWithForm';
import { isDefined } from 'twenty-shared/utils';

type RecordFormRelationToOneFieldInputProps = {
  label?: string;
  relationObjectMetadataNameSingular: string;
  defaultValue?: FieldRelationToOneValue | string;
  onChange: (value: string | null) => void;
  onClear?: () => void;
};

export const RecordFormRelationToOneFieldInput = ({
  label,
  relationObjectMetadataNameSingular,
  defaultValue,
  onChange,
  onClear,
}: RecordFormRelationToOneFieldInputProps) => {
  const { objectMetadataItem: relationObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: relationObjectMetadataNameSingular,
    });

  const { createRelationTargetRecordWithForm } =
    useCreateRelationTargetRecordWithForm({ relationObjectMetadataItem });

  const handleCreate = async (searchInput?: string) => {
    const createdRecord = await createRelationTargetRecordWithForm(searchInput);

    if (isDefined(createdRecord)) {
      onChange(createdRecord.id);
    }
  };

  return (
    <FormSingleRecordPicker
      label={label}
      defaultValue={
        isFieldRelationManyToOneValue(defaultValue)
          ? (defaultValue?.id ?? null)
          : defaultValue
      }
      onChange={onChange}
      onClear={onClear}
      onCreate={handleCreate}
      objectNameSingulars={[relationObjectMetadataNameSingular]}
    />
  );
};
