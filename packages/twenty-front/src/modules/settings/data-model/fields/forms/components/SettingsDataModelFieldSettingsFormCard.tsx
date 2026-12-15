import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsDataModelFieldAddressForm } from '@/settings/data-model/fields/forms/address/components/SettingsDataModelFieldAddressForm';
import { SettingsDataModelFieldBooleanForm } from '@/settings/data-model/fields/forms/boolean/components/SettingsDataModelFieldBooleanForm';
import { SettingsDataModelFieldCategoriesForm } from '@/settings/data-model/fields/forms/categories/components/SettingsDataModelFieldCategoriesForm';
import { SettingsDataModelFieldIsUniqueForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIsUniqueForm';
import { SettingsDataModelFieldMaxValuesForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldMaxValuesForm';
import { SettingsDataModelFieldTextSettingsFormCard } from '@/settings/data-model/fields/forms/components/text/SettingsDataModelFieldTextSettingsFormCard';
import { SettingsDataModelFieldCurrencyForm } from '@/settings/data-model/fields/forms/currency/components/SettingsDataModelFieldCurrencyForm';
import { SettingsDataModelFieldDateSettingsFormCard } from '@/settings/data-model/fields/forms/date/components/SettingsDataModelFieldDateSettingsFormCard';
import { SettingsDataModelFieldNumberSettingsFormCard } from '@/settings/data-model/fields/forms/number/components/SettingsDataModelFieldNumberSettingsFormCard';
import { SettingsDataModelFieldPhonesSettingsFormCard } from '@/settings/data-model/fields/forms/phones/components/SettingsDataModelFieldPhonesSettingsFormCard';
import { SettingsDataModelFieldSelectForm } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectForm';

import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { SettingsDataModelFieldLinksVariantForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldLinksVariantForm';
import { SettingsDataModelFieldOnClickActionForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldOnClickActionForm';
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
  if (!hasFieldTypeSettings(fieldType)) {
    return null;
  }

  if (fieldType === FieldMetadataType.BOOLEAN) {
    return (
      <SettingsFormCard>
        <SettingsDataModelFieldBooleanForm
          existingFieldMetadataId={existingFieldMetadataId}
          disabled={disabled}
        />
      </SettingsFormCard>
    );
  }

  if (fieldType === FieldMetadataType.CURRENCY) {
    return (
      <SettingsFormCard>
        <SettingsDataModelFieldCurrencyForm
          existingFieldMetadataId={existingFieldMetadataId}
          disabled={disabled}
        />
      </SettingsFormCard>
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
      <SettingsFormCard>
        <SettingsDataModelFieldAddressForm
          existingFieldMetadataId={existingFieldMetadataId}
          disabled={disabled}
        />
      </SettingsFormCard>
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
      <SettingsFormCard key={fieldType}>
        <SettingsDataModelFieldSelectForm
          existingFieldMetadataId={existingFieldMetadataId}
          fieldType={fieldType}
          disabled={disabled}
        />
      </SettingsFormCard>
    );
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
      {fieldType === FieldMetadataType.EMAILS && (
        <>
          <SettingsCardSeparator />
          <SettingsDataModelFieldCategoriesForm
            existingFieldMetadataId={existingFieldMetadataId}
            fieldType={fieldType}
            disabled={disabled}
          />
        </>
      )}
    </SettingsFormCard>
  );
};
