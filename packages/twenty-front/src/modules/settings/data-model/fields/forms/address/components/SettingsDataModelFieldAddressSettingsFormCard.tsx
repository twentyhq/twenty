import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsDataModelFieldAddressForm } from '@/settings/data-model/fields/forms/address/components/SettingsDataModelFieldAddressForm';

type SettingsDataModelFieldAddressSettingsFormCardProps = {
  disabled?: boolean;
  existingFieldMetadataId: string;
};

export const SettingsDataModelFieldAddressSettingsFormCard = ({
  disabled,
  existingFieldMetadataId,
}: SettingsDataModelFieldAddressSettingsFormCardProps) => (
  <SettingsFormCard>
    <SettingsDataModelFieldAddressForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
    />
  </SettingsFormCard>
);
