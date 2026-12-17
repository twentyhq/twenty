import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';

import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';

type SettingsDataModelFieldFormulaEvaluationEffectProps = {
  isAggregating: boolean;
};

export const SettingsDataModelFieldFormulaEvaluationEffect = ({
  isAggregating,
}: SettingsDataModelFieldFormulaEvaluationEffectProps) => {
  const { getValues, setValue } =
    useFormContext<SettingsDataModelFieldFormulaFormValues>();

  useEffect(() => {
    if (isAggregating && getValues('formulaEvaluation') !== 'STORED') {
      setValue('formulaEvaluation', 'STORED', { shouldDirty: true });
    }
  }, [isAggregating, getValues, setValue]);

  return null;
};
