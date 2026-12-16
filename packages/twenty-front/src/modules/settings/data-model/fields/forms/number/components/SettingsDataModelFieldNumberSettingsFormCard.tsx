import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsDataModelFieldIsUniqueForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIsUniqueForm';
import { SettingsDataModelFieldNumberForm } from '@/settings/data-model/fields/forms/number/components/SettingsDataModelFieldNumberForm';
import { FieldMetadataType } from 'twenty-shared/types';

type SettingsDataModelFieldNumberSettingsFormCardProps = {
  disabled?: boolean;
  existingFieldMetadataId: string;
  objectNameSingular: string;
};

export const SettingsDataModelFieldNumberSettingsFormCard = ({
  disabled,
  existingFieldMetadataId,
  objectNameSingular,
}: SettingsDataModelFieldNumberSettingsFormCardProps) => (
  <SettingsFormCard>
    <SettingsDataModelFieldNumberForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
    />
    <SettingsCardSeparator />
    <SettingsDataModelFieldIsUniqueForm
      fieldType={FieldMetadataType.NUMBER}
      existingFieldMetadataId={existingFieldMetadataId}
      objectNameSingular={objectNameSingular}
      disabled={disabled}
    />
  </SettingsFormCard>
);
