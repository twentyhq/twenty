import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsDataModelFieldAddressSettingsFormCard } from '@/settings/data-model/fields/forms/address/components/SettingsDataModelFieldAddressSettingsFormCard';
import { SettingsDataModelFieldBooleanSettingsFormCard } from '@/settings/data-model/fields/forms/boolean/components/SettingsDataModelFieldBooleanSettingsFormCard';
import { SettingsDataModelFieldIsUniqueForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIsUniqueForm';
import { SettingsDataModelFieldMaxValuesForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldMaxValuesForm';
import { SettingsDataModelFieldTextSettingsFormCard } from '@/settings/data-model/fields/forms/components/text/SettingsDataModelFieldTextSettingsFormCard';
import { SettingsDataModelFieldCurrencySettingsFormCard } from '@/settings/data-model/fields/forms/currency/components/SettingsDataModelFieldCurrencySettingsFormCard';
import { SettingsDataModelFieldDateSettingsFormCard } from '@/settings/data-model/fields/forms/date/components/SettingsDataModelFieldDateSettingsFormCard';
import { SettingsDataModelFieldNumberSettingsFormCard } from '@/settings/data-model/fields/forms/number/components/SettingsDataModelFieldNumberSettingsFormCard';
import { SettingsDataModelFieldPhonesSettingsFormCard } from '@/settings/data-model/fields/forms/phones/components/SettingsDataModelFieldPhonesSettingsFormCard';
import { SettingsDataModelFieldSelectSettingsFormCard } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectSettingsFormCard';

import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { SettingsDataModelFieldLinksVariantForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldLinksVariantForm';
import { SettingsDataModelFieldOnClickActionForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldOnClickActionForm';
import { SETTINGS_PREVIEWABLE_FIELD_TYPES } from '@/settings/data-model/constants/SettingsPreviewableFieldTypes';
import { hasFieldTypeSettings } from '@/settings/data-model/fields/forms/utils/hasFieldTypeSettings';
import { FieldMetadataType } from '~/generated-metadata/graphql';

type SettingsDataModelFieldSettingsFormCardProps = {
  existingFieldMetadataId: string;
  fieldType: FieldMetadataType;
  objectNameSingular: string;
  disabled?: boolean;
};

export const SettingsDataModelFieldSettingsFormCard = ({
  existingFieldMetadataId,
  fieldType,
  objectNameSingular,
  disabled = false,
}: SettingsDataModelFieldSettingsFormCardProps) => {
  if (!SETTINGS_PREVIEWABLE_FIELD_TYPES.includes(fieldType)) {
    return null;
  }

  if (fieldType === FieldMetadataType.BOOLEAN) {
    return (
      <SettingsDataModelFieldBooleanSettingsFormCard
        existingFieldMetadataId={existingFieldMetadataId}
        disabled={disabled}
      />
    );
  }

  if (fieldType === FieldMetadataType.CURRENCY) {
    return (
      <SettingsDataModelFieldCurrencySettingsFormCard
        existingFieldMetadataId={existingFieldMetadataId}
        disabled={disabled}
      />
    );
  }

  if (
    fieldType === FieldMetadataType.DATE ||
    fieldType === FieldMetadataType.DATE_TIME
  ) {
    return (
      <SettingsDataModelFieldDateSettingsFormCard
        key={fieldType}
        existingFieldMetadataId={existingFieldMetadataId}
        fieldType={fieldType}
        objectNameSingular={objectNameSingular}
        disabled={disabled}
      />
    );
  }

  if (fieldType === FieldMetadataType.NUMBER) {
    return (
      <SettingsDataModelFieldNumberSettingsFormCard
        existingFieldMetadataId={existingFieldMetadataId}
        objectNameSingular={objectNameSingular}
        disabled={disabled}
      />
    );
  }

  if (fieldType === FieldMetadataType.TEXT) {
    return (
      <SettingsDataModelFieldTextSettingsFormCard
        existingFieldMetadataId={existingFieldMetadataId}
        objectNameSingular={objectNameSingular}
        disabled={disabled}
      />
    );
  }

  if (fieldType === FieldMetadataType.ADDRESS) {
    return (
      <SettingsDataModelFieldAddressSettingsFormCard
        existingFieldMetadataId={existingFieldMetadataId}
        disabled={disabled}
      />
    );
  }

  if (fieldType === FieldMetadataType.PHONES) {
    return (
      <SettingsDataModelFieldPhonesSettingsFormCard
        existingFieldMetadataId={existingFieldMetadataId}
        objectNameSingular={objectNameSingular}
        disabled={disabled}
      />
    );
  }

  if (
    fieldType === FieldMetadataType.SELECT ||
    fieldType === FieldMetadataType.MULTI_SELECT
  ) {
    return (
      <SettingsDataModelFieldSelectSettingsFormCard
        key={fieldType}
        existingFieldMetadataId={existingFieldMetadataId}
        fieldType={fieldType}
        disabled={disabled}
      />
    );
  }

  if (!hasFieldTypeSettings(fieldType)) {
    return null;
  }

  return (
    <SettingsFormCard key={fieldType}>
      {[
        FieldMetadataType.EMAILS,
        FieldMetadataType.LINKS,
        FieldMetadataType.ARRAY,
        FieldMetadataType.FILES,
      ].includes(fieldType) && (
        <>
          <SettingsDataModelFieldMaxValuesForm
            existingFieldMetadataId={existingFieldMetadataId}
            fieldType={fieldType}
            disabled={disabled}
          />
          <SettingsCardSeparator />
        </>
      )}
      {fieldType === FieldMetadataType.LINKS && (
        <>
          <SettingsDataModelFieldLinksVariantForm
            existingFieldMetadataId={existingFieldMetadataId}
            disabled={disabled}
          />
          <SettingsCardSeparator />
        </>
      )}
      {(fieldType === FieldMetadataType.EMAILS ||
        fieldType === FieldMetadataType.LINKS) && (
        <>
          <SettingsDataModelFieldOnClickActionForm
            existingFieldMetadataId={existingFieldMetadataId}
            fieldType={fieldType}
            disabled={disabled}
          />
          <SettingsCardSeparator />
        </>
      )}
      <SettingsDataModelFieldIsUniqueForm
        fieldType={fieldType}
        existingFieldMetadataId={existingFieldMetadataId}
        objectNameSingular={objectNameSingular}
        disabled={disabled}
      />
    </SettingsFormCard>
  );
};
