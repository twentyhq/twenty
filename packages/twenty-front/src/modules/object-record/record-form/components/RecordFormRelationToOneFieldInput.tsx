import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';
import {
  FormRelationToOneFieldInput,
  type FormRelationToOneFieldInputProps,
} from '@/object-record/record-field/ui/form-types/components/FormRelationToOneFieldInput';
import { useRequestRelationTargetRecordCreation } from '@/object-record/record-form/hooks/useRequestRelationTargetRecordCreation';
import { canCreateRecordsForObjectMetadataItem } from '@/object-record/utils/canCreateRecordsForObjectMetadataItem';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

type RecordFormRelationToOneFieldInputProps = Pick<
  FormRelationToOneFieldInputProps,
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
  const { objectMetadataItem: relationObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: relationObjectMetadataNameSingular,
    });

  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: relationObjectMetadataNameSingular,
  });

  const { requestRelationTargetRecordCreation } =
    useRequestRelationTargetRecordCreation({ relationObjectMetadataItem });

  const relationObjectPermissions = useObjectPermissionsForObject(
    relationObjectMetadataItem.id,
  );

  const canCreateRelationTargetRecord = canCreateRecordsForObjectMetadataItem({
    objectPermissions: relationObjectPermissions,
    objectMetadataItem: relationObjectMetadataItem,
  });

  const handleCreate = async (searchInput?: string) => {
    const createdRecord = await requestRelationTargetRecordCreation({
      searchInput,
      canCreateAnother: false,
      canStackOnSameObjectForm: true,
      createRecord: (draftRecord) =>
        createOneRecord({ ...draftRecord, id: v4() }),
    });

    if (isDefined(createdRecord)) {
      onChange(createdRecord.id);
    }
  };

  return (
    <FormRelationToOneFieldInput
      label={label}
      objectNameSingular={relationObjectMetadataNameSingular}
      defaultValue={defaultValue}
      onChange={onChange}
      onClear={onClear}
      onCreate={canCreateRelationTargetRecord ? handleCreate : undefined}
    />
  );
};
