import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsDataModelFieldBooleanForm } from '@/settings/data-model/fields/forms/boolean/components/SettingsDataModelFieldBooleanForm';

type SettingsDataModelFieldBooleanSettingsFormCardProps = {
  existingFieldMetadataId: string;
  disabled?: boolean;
};

export const SettingsDataModelFieldBooleanSettingsFormCard = ({
  existingFieldMetadataId,
  disabled = false,
}: SettingsDataModelFieldBooleanSettingsFormCardProps) => (
  <SettingsFormCard>
    <SettingsDataModelFieldBooleanForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
    />
  </SettingsFormCard>
);
