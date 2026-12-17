import { SettingsFormCard } from '@/settings/components/SettingsFormCard';

import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { SettingsDataModelFieldCategoriesForm } from '@/settings/data-model/fields/forms/categories/components/SettingsDataModelFieldCategoriesForm';
import { SettingsDataModelFieldIsUniqueForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIsUniqueForm';
import { SettingsDataModelFieldMaxValuesForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldMaxValuesForm';
import { SettingsDataModelFieldOnClickActionForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldOnClickActionForm';
import { SettingsDataModelFieldPhonesForm } from '@/settings/data-model/fields/forms/phones/components/SettingsDataModelFieldPhonesForm';
import { FieldMetadataType } from 'twenty-shared/types';

type SettingsDataModelFieldPhonesSettingsFormCardProps = {
  disabled?: boolean;
  existingFieldMetadataId: string;
  objectNameSingular: string;
};

export const SettingsDataModelFieldPhonesSettingsFormCard = ({
  disabled,
  existingFieldMetadataId,
  objectNameSingular,
}: SettingsDataModelFieldPhonesSettingsFormCardProps) => (
  <SettingsFormCard>
    <SettingsDataModelFieldPhonesForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
    />
    <SettingsCardSeparator />
    <SettingsDataModelFieldMaxValuesForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
      fieldType={FieldMetadataType.PHONES}
    />
    <SettingsCardSeparator />
    <SettingsDataModelFieldOnClickActionForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
      fieldType={FieldMetadataType.PHONES}
    />
    <SettingsCardSeparator />
    <SettingsDataModelFieldIsUniqueForm
      fieldType={FieldMetadataType.PHONES}
      existingFieldMetadataId={existingFieldMetadataId}
      objectNameSingular={objectNameSingular}
      disabled={disabled}
    />
    <SettingsCardSeparator />
    <SettingsDataModelFieldCategoriesForm
      disabled={disabled}
      existingFieldMetadataId={existingFieldMetadataId}
      fieldType={FieldMetadataType.PHONES}
    />
  </SettingsFormCard>
);
