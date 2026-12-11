import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsDataModelFieldSelectForm } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectForm';
import { type FieldMetadataType } from 'twenty-shared/types';

type SettingsDataModelFieldSelectSettingsFormCardProps = {
  fieldType: FieldMetadataType.SELECT | FieldMetadataType.MULTI_SELECT;
  existingFieldMetadataId: string;
  disabled?: boolean;
};

export const SettingsDataModelFieldSelectSettingsFormCard = ({
  fieldType,
  existingFieldMetadataId,
  disabled = false,
}: SettingsDataModelFieldSelectSettingsFormCardProps) => (
  <SettingsFormCard>
    <SettingsDataModelFieldSelectForm
      fieldType={fieldType}
      existingFieldMetadataId={existingFieldMetadataId}
      disabled={disabled}
    />
  </SettingsFormCard>
);
