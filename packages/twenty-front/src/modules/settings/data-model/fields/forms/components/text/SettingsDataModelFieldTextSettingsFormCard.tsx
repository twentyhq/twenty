import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { SettingsFormCard } from '@/settings/components/SettingsFormCard';

import { SettingsDataModelFieldIsUniqueForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIsUniqueForm';
import { SettingsDataModelFieldTextForm } from '@/settings/data-model/fields/forms/components/text/SettingsDataModelFieldTextForm';
import { FieldMetadataType } from 'twenty-shared/types';

type SettingsDataModelFieldTextSettingsFormCardProps = {
  disabled?: boolean;
  existingFieldMetadataId: string;
  objectNameSingular: string;
};

export const SettingsDataModelFieldTextSettingsFormCard = ({
  disabled,
  existingFieldMetadataId,
  objectNameSingular,
}: SettingsDataModelFieldTextSettingsFormCardProps) => (
  <SettingsFormCard>
    <SettingsDataModelFieldTextForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
    />
    <SettingsCardSeparator />
    <SettingsDataModelFieldIsUniqueForm
      fieldType={FieldMetadataType.TEXT}
      existingFieldMetadataId={existingFieldMetadataId}
      objectNameSingular={objectNameSingular}
      disabled={disabled}
    />
  </SettingsFormCard>
);
