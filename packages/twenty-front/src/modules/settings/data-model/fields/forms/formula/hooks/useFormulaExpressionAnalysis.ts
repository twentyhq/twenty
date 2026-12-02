import { isNonEmptyString } from '@sniptt/guards';
import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import {
  type FieldMetadataFormulaEvaluation,
  type ValidationRuleCompilationResult,
  type ValidationRuleFieldDescriptor,
} from 'twenty-shared/types';
import {
  compileFormulaExpression,
  getFormulaEvaluationFromBindings,
  isDefined,
  readLruEntry,
  writeLruEntry,
} from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { buildFormulaFieldEditorInputs } from '@/settings/data-model/fields/forms/formula/utils/buildFormulaFieldEditorInputs';
import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';

const COMPILATION_CACHE_SIZE = 16;

export type FormulaExpressionAnalysis = {
  fields: ValidationRuleFieldDescriptor[];
  editorFields: ValidationRuleEditorField[];
  hasFormula: boolean;
  isAggregating: boolean;
  isComputableOnSave: boolean;
  evaluation: FieldMetadataFormulaEvaluation;
  compileExpression: (expression: string) => ValidationRuleCompilationResult;
  isAggregatingExpression: (expression: string) => boolean;
};

export const useFormulaExpressionAnalysis = ({
  objectMetadataItem,
  existingFieldMetadataId,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  existingFieldMetadataId?: string;
}): FormulaExpressionAnalysis => {
  const { control } = useFormContext<SettingsDataModelFieldFormulaFormValues>();
  const [formula, formulaCurrencyCode, formulaEvaluation] = useWatch({
    control,
    name: ['formula', 'formulaCurrencyCode', 'formulaEvaluation'],
  });
  const { objectMetadataItems } = useObjectMetadataItems();

  const { fields, editorFields, compilationCache } = useMemo(
    () => ({
      ...buildFormulaFieldEditorInputs({
        objectMetadataItem,
        objectMetadataItems,
        fieldMetadataId: existingFieldMetadataId,
      }),
      compilationCache: new Map<string, ValidationRuleCompilationResult>(),
    }),
    [objectMetadataItem, objectMetadataItems, existingFieldMetadataId],
  );

  const compile = ({
    expression,
    evaluation,
  }: {
    expression: string;
    evaluation?: FieldMetadataFormulaEvaluation;
  }) => {
    const cacheKey = `${evaluation ?? ''}:${expression}`;
    const cachedCompilation = readLruEntry({
      map: compilationCache,
      key: cacheKey,
    });

    if (isDefined(cachedCompilation)) {
      return cachedCompilation;
    }

    const compilation = compileFormulaExpression({
      expression,
      fields,
      evaluation,
    });

    writeLruEntry({
      map: compilationCache,
      key: cacheKey,
      value: compilation,
      maxEntries: COMPILATION_CACHE_SIZE,
    });

    return compilation;
  };

  const isAggregatingExpression = (expression: string) => {
    if (!isNonEmptyString(expression)) {
      return false;
    }

    const compilation = compile({ expression });

    return (
      compilation.isValid &&
      getFormulaEvaluationFromBindings({
        bindings: compilation.bindings,
        fields,
      }) === 'STORED'
    );
  };

  const expressions = [formula, formulaCurrencyCode].filter(isNonEmptyString);
  const isAggregating = expressions.some(isAggregatingExpression);

  return {
    fields,
    editorFields,
    hasFormula: isNonEmptyString(formula),
    isAggregating,
    isComputableOnSave: expressions.every(
      (expression) => compile({ expression, evaluation: 'WRITE_TIME' }).isValid,
    ),
    evaluation: isAggregating ? 'STORED' : (formulaEvaluation ?? 'QUERY_TIME'),
    compileExpression: (expression) =>
      compile({ expression, evaluation: formulaEvaluation }),
    isAggregatingExpression,
  };
};
