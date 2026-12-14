import { t } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import { FieldMetadataType } from 'twenty-shared/types';
import { Section } from 'twenty-ui/components/layout';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsDataModelFieldFormulaEvaluationField } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaEvaluationField';
import {
  SettingsDataModelFieldFormulaForm,
  type SettingsDataModelFieldFormulaFormValues,
} from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { useFormulaExpressionAnalysis } from '@/settings/data-model/fields/forms/formula/hooks/useFormulaExpressionAnalysis';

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

type SettingsDataModelFieldFormulaSectionContentProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldType: FieldMetadataType;
  existingFieldMetadataId?: string;
};

export const SettingsDataModelFieldFormulaSectionContent = ({
  objectMetadataItem,
  fieldType,
  existingFieldMetadataId,
}: SettingsDataModelFieldFormulaSectionContentProps) => {
  const { t } = useLingui();
  const { getValues, setValue } =
    useFormContext<SettingsDataModelFieldFormulaFormValues>();
  const {
    fields,
    editorFields,
    compileExpression,
    hasFormula,
    isAggregating,
    isComputableOnSave,
    evaluation,
  } = useFormulaExpressionAnalysis({
    objectMetadataItem,
    existingFieldMetadataId,
  });

  useEffect(() => {
    if (isAggregating && getValues('formulaEvaluation') !== 'STORED') {
      setValue('formulaEvaluation', 'STORED', { shouldDirty: true });
    }
  }, [isAggregating, getValues, setValue]);

  return (
    <>
      <Section.Root>
        <Section.Header
          title={t`Formula`}
          description={getFormulaSectionDescription(fieldType)}
        />
        <SettingsDataModelFieldFormulaForm
          fields={fields}
          editorFields={editorFields}
          compileExpression={compileExpression}
          name="formula"
          ariaLabel={t`Formula`}
        />
      </Section.Root>
      {fieldType === FieldMetadataType.CURRENCY && (
        <Section.Root>
          <Section.Header
            title={t`Formula currency`}
            description={t`The currency of the computed amount: a code in quotes such as "USD", or the currency code of another field.`}
          />
          <SettingsDataModelFieldFormulaForm
            fields={fields}
            editorFields={editorFields}
            compileExpression={compileExpression}
            name="formulaCurrencyCode"
            ariaLabel={t`Formula currency`}
          />
        </Section.Root>
      )}
      <SettingsDataModelFieldFormulaEvaluationField
        hasFormula={hasFormula}
        isAggregating={isAggregating}
        isComputableOnSave={isComputableOnSave}
        evaluation={evaluation}
      />
    </>
  );
};
