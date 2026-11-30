import { t } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useCallback } from 'react';
import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isFormulaFieldMetadataType } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { useFormContext, useFormState } from 'react-hook-form';

import { AiChatFormContextEffect } from '@/ai-chat/components/AiChatFormContextEffect';
import { useSetAiChatFormContextFocusedField } from '@/ai-chat/hooks/useSetAiChatFormContextFocusedField';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsDataModelFieldFormulaEvaluationField } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaEvaluationField';
import {
  SettingsDataModelFieldFormulaForm,
  type SettingsDataModelFieldFormulaFormValues,
} from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';

const getFormulaSectionDescription = (fieldType: FieldMetadataType) => {
  if (fieldType === FieldMetadataType.SELECT) {
    return t`Compute this field from other fields. The formula must return one of the option values, in quotes. Leave empty to pick values by hand.`;
  }

  if (fieldType === FieldMetadataType.RATING) {
    return t`Compute this field from other fields. The formula must return a number from 1 to 5. Leave empty to rate by hand.`;
  }

  if (fieldType === FieldMetadataType.CURRENCY) {
    return t`Compute the amount from other fields, in micros: 1 unit is 1,000,000. Leave empty to enter values by hand.`;
  }

  return t`Compute this field from other fields. Leave empty to enter values by hand.`;
};

type SettingsDataModelFieldFormulaSectionProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldType: FieldMetadataType;
  existingFieldMetadataId?: string;
};

export const SettingsDataModelFieldFormulaSection = ({
  objectMetadataItem,
  fieldType,
  existingFieldMetadataId,
}: SettingsDataModelFieldFormulaSectionProps) => {
  const { t } = useLingui();
  const isFormulaFieldEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_FORMULA_FIELD_ENABLED,
  );
  const { control, getValues } =
    useFormContext<SettingsDataModelFieldFormulaFormValues>();
  const { dirtyFields } = useFormState({
    control,
    name: ['formula', 'formulaCurrencyCode'],
  });

  const isFormulaEditable =
    isFormulaFieldEnabled && isFormulaFieldMetadataType(fieldType);
  const isCurrencyFormula = fieldType === FieldMetadataType.CURRENCY;

  const readFormulaFields = useCallback(() => {
    if (!isFormulaEditable) {
      return [];
    }

    const formulaFields = [
      { name: 'formula' as const, label: t`Formula` },
      ...(isCurrencyFormula
        ? [{ name: 'formulaCurrencyCode' as const, label: t`Formula currency` }]
        : []),
    ];

    return formulaFields.map(({ name, label }) => ({
      name,
      label,
      value: getValues(name) ?? '',
      isChanged: dirtyFields[name] === true,
    }));
  }, [isFormulaEditable, isCurrencyFormula, t, getValues, dirtyFields]);

  const formulaFormId = `field-formula-${objectMetadataItem.id}-${existingFieldMetadataId ?? 'new'}`;
  const { setAiChatFormContextFocusedField } =
    useSetAiChatFormContextFocusedField(formulaFormId);

  if (!isFormulaEditable) {
    return null;
  }

  return (
    <>
      <AiChatFormContextEffect
        formId={formulaFormId}
        label={t`Formula field`}
        resource={
          isDefined(existingFieldMetadataId)
            ? { type: 'fieldMetadata', id: existingFieldMetadataId }
            : { type: 'objectMetadata', id: objectMetadataItem.id }
        }
        readFields={readFormulaFields}
      />
      <Section.Root>
        <Section.Header
          title={t`Formula`}
          description={getFormulaSectionDescription(fieldType)}
        />
        <div onFocus={() => setAiChatFormContextFocusedField('formula')}>
          <SettingsDataModelFieldFormulaForm
            objectMetadataItem={objectMetadataItem}
            existingFieldMetadataId={existingFieldMetadataId}
            name="formula"
            ariaLabel={t`Formula`}
          />
        </div>
      </Section.Root>
      {isCurrencyFormula && (
        <Section.Root>
          <Section.Header
            title={t`Formula currency`}
            description={t`The currency of the computed amount: a code in quotes such as "USD", or the currency code of another field.`}
          />
          <div
            onFocus={() =>
              setAiChatFormContextFocusedField('formulaCurrencyCode')
            }
          >
            <SettingsDataModelFieldFormulaForm
              objectMetadataItem={objectMetadataItem}
              existingFieldMetadataId={existingFieldMetadataId}
              name="formulaCurrencyCode"
              ariaLabel={t`Formula currency`}
            />
          </div>
        </Section.Root>
      )}
      <SettingsDataModelFieldFormulaEvaluationField
        objectMetadataItem={objectMetadataItem}
        existingFieldMetadataId={existingFieldMetadataId}
      />
    </>
  );
};
