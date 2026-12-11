import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsDataModelFieldCurrencyForm } from '@/settings/data-model/fields/forms/currency/components/SettingsDataModelFieldCurrencyForm';

type SettingsDataModelFieldCurrencySettingsFormCardProps = {
  disabled?: boolean;
  existingFieldMetadataId: string;
};

export const SettingsDataModelFieldCurrencySettingsFormCard = ({
  disabled,
  existingFieldMetadataId,
}: SettingsDataModelFieldCurrencySettingsFormCardProps) => (
  <SettingsFormCard>
    <SettingsDataModelFieldCurrencyForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
    />
  </SettingsFormCard>
);
