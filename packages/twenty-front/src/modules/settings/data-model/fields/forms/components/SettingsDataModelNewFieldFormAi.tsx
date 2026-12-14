import { isNonEmptyString } from '@sniptt/guards';
import { useFormContext, useWatch } from 'react-hook-form';
import { type FieldMetadataFormulaEvaluation } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { computeMetadataNameFromLabel } from '@/object-metadata/utils/computeMetadataNameFromLabel';
import { getErrorMessageFromError } from '@/object-metadata/utils/metadataLabelErrorMessages';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { useFormulaExpressionAnalysis } from '@/settings/data-model/fields/forms/formula/hooks/useFormulaExpressionAnalysis';
import {
  buildNewFieldSettingsFormAiIntegration,
  type NewFieldSettingsFormAiValues,
} from '@/settings/data-model/fields/forms/utils/buildNewFieldSettingsFormAiIntegration';
import { type FieldMetadataType } from '~/generated-metadata/graphql';

type SettingsDataModelNewFieldFormAiFormValues =
  NewFieldSettingsFormAiValues & {
    name: string;
    formulaEvaluation?: FieldMetadataFormulaEvaluation;
  };

type SettingsDataModelNewFieldFormAiProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldType: FieldMetadataType;
};

export const SettingsDataModelNewFieldFormAi = ({
  objectMetadataItem,
  fieldType,
}: SettingsDataModelNewFieldFormAiProps) => {
  const { control, setValue, formState } =
    useFormContext<SettingsDataModelNewFieldFormAiFormValues>();
  const [label, icon, options, formula, formulaCurrencyCode] = useWatch({
    control,
    name: ['label', 'icon', 'options', 'formula', 'formulaCurrencyCode'],
  });
  const { isAggregatingExpression } = useFormulaExpressionAnalysis({
    objectMetadataItem,
  });
  const labelErrorMessage = getErrorMessageFromError(
    formState.errors.label?.message,
  );

  const handleUpdate = (update: Partial<NewFieldSettingsFormAiValues>) => {
    if (isDefined(update.label)) {
      const label = update.label.slice(0, FIELD_NAME_MAXIMUM_LENGTH);

      setValue('name', computeMetadataNameFromLabel(label), {
        shouldDirty: true,
      });
      setValue('label', label, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    if (isDefined(update.icon)) {
      setValue('icon', update.icon, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    if (isDefined(update.options)) {
      setValue('options', update.options, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    if (isDefined(update.formula)) {
      setValue('formula', update.formula, { shouldDirty: true });
    }

    if (isDefined(update.formulaCurrencyCode)) {
      setValue('formulaCurrencyCode', update.formulaCurrencyCode, {
        shouldDirty: true,
      });
    }

    if (
      [update.formula, update.formulaCurrencyCode].some(
        (expression) =>
          isDefined(expression) && isAggregatingExpression(expression),
      )
    ) {
      setValue('formulaEvaluation', 'STORED', { shouldDirty: true });
    }
  };

  return (
    <SettingsFormAi
      integration={buildNewFieldSettingsFormAiIntegration({
        objectMetadataItem,
        fieldType,
        values: { label, icon, options, formula, formulaCurrencyCode },
        validationErrors: isNonEmptyString(labelErrorMessage)
          ? [{ field: 'label', message: labelErrorMessage }]
          : [],
        onUpdate: handleUpdate,
      })}
    />
  );
};
