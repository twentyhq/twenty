import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { type FieldRelationToOneValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRelationManyToOneValue } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOneValue';
import { useCreateRelationTargetRecordWithForm } from '@/object-record/record-form/hooks/useCreateRelationTargetRecordWithForm';
import { canCreateRecordsForObjectMetadataItem } from '@/object-record/utils/canCreateRecordsForObjectMetadataItem';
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

  const relationObjectPermissions = useObjectPermissionsForObject(
    relationObjectMetadataItem.id,
  );

  const canCreateRelationTargetRecord = canCreateRecordsForObjectMetadataItem({
    objectPermissions: relationObjectPermissions,
    objectMetadataItem: relationObjectMetadataItem,
  });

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
      onCreate={canCreateRelationTargetRecord ? handleCreate : undefined}
      objectNameSingulars={[relationObjectMetadataNameSingular]}
    />
  );
};
