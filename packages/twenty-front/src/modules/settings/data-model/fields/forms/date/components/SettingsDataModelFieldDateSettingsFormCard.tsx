import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsDataModelFieldIsUniqueForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIsUniqueForm';
import { SettingsDataModelFieldDateForm } from '@/settings/data-model/fields/forms/date/components/SettingsDataModelFieldDateForm';
import { type FieldMetadataType } from 'twenty-shared/types';

type SettingsDataModelFieldDateSettingsFormCardProps = {
  disabled?: boolean;
  fieldType: FieldMetadataType.DATE_TIME | FieldMetadataType.DATE;
  existingFieldMetadataId: string;
  objectNameSingular: string;
};

export const SettingsDataModelFieldDateSettingsFormCard = ({
  disabled,
  fieldType,
  existingFieldMetadataId,
  objectNameSingular,
}: SettingsDataModelFieldDateSettingsFormCardProps) => (
  <SettingsFormCard>
    <SettingsDataModelFieldDateForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
    />
    <SettingsCardSeparator />
    <SettingsDataModelFieldIsUniqueForm
      fieldType={fieldType}
      existingFieldMetadataId={existingFieldMetadataId}
      objectNameSingular={objectNameSingular}
      disabled={disabled}
    />
  </SettingsFormCard>
);
