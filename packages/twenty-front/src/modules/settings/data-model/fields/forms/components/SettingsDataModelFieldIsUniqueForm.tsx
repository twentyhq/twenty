import { isNonEmptyString } from '@sniptt/guards';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { useFieldMetadataItemById } from '@/object-metadata/hooks/useFieldMetadataItemById';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { canBeUnique } from '@/settings/data-model/fields/forms/utils/canBeUnique';
import { SETTINGS_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/constants/SettingsFieldFormDefinition';
import { type FieldMetadataType } from 'twenty-shared/types';
import { IconKey } from 'twenty-ui/icon';
import { Switch } from 'twenty-ui/primitives/input';
import { useLingui } from '@lingui/react/macro';

type SettingsDataModelFieldIsUniqueFormValues = {
  isUnique: boolean;
  formula?: string;
};

type SettingsDataModelFieldIsUniqueFormProps = {
  objectNameSingular: string;
  fieldType: FieldMetadataType;
  existingFieldMetadataId: string;
  disabled?: boolean;
};

export const SettingsDataModelFieldIsUniqueForm = ({
  fieldType,
  existingFieldMetadataId,
  objectNameSingular,
  disabled = false,
}: SettingsDataModelFieldIsUniqueFormProps) => {
  const { t } = useLingui();
  const { control } =
    useFormContext<SettingsDataModelFieldIsUniqueFormValues>();

  const formula = useWatch({ control, name: 'formula' });
  const hasFormula = isNonEmptyString(formula?.trim());

  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const { fieldMetadataItem } = useFieldMetadataItemById(
    existingFieldMetadataId,
  );

  const hasStandardUniqueIndex = objectMetadataItem.indexMetadatas.some(
    (index) =>
      index.isUnique &&
      !getIsMetadataItemCustom(index) &&
      index.indexFieldMetadatas?.some(
        (field) => field.fieldMetadataId === existingFieldMetadataId,
      ),
  );

  if (!canBeUnique({ type: fieldType })) {
    return null;
  }

  return (
    <Controller
      name="isUnique"
      defaultValue={fieldMetadataItem?.isUnique || false}
      control={control}
      render={({ field: { onChange, value } }) => {
        const isUnique = value ?? false;
        // Left enabled while on, so a unique field gaining a formula can still be switched off
        const isBlockedByFormula = hasFormula && !isUnique;

        return (
          <>
            <SettingsOptionCardContentSelect
              Icon={IconKey}
              title={t(SETTINGS_FIELD_FORM_DEFINITION.isUnique.label)}
              description={
                hasFormula
                  ? t`Formula fields cannot be unique`
                  : t`Prevent from assigning the same value to different records`
              }
            >
              <Switch
                aria-label={t(SETTINGS_FIELD_FORM_DEFINITION.isUnique.label)}
                size="sm"
                checked={isUnique}
                onCheckedChange={(value) => onChange(value)}
                disabled={
                  disabled || hasStandardUniqueIndex || isBlockedByFormula
                }
              />
            </SettingsOptionCardContentSelect>
          </>
        );
      }}
    />
  );
};
