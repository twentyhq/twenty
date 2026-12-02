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

  const compile = (
    expression: string,
    evaluation?: FieldMetadataFormulaEvaluation,
  ) => {
    const cacheKey = `${evaluation ?? ''}:${expression}`;
    const compilation =
      compilationCache.get(cacheKey) ??
      compileFormulaExpression({ expression, fields, evaluation });

    // Re-inserting moves this entry to the most recently used end; eviction drops the first key
    compilationCache.delete(cacheKey);

    if (compilationCache.size >= COMPILATION_CACHE_SIZE) {
      const [oldestCacheKey] = compilationCache.keys();

      compilationCache.delete(oldestCacheKey);
    }

    compilationCache.set(cacheKey, compilation);

    return compilation;
  };

  const isAggregatingExpression = (expression: string) => {
    if (!isNonEmptyString(expression)) {
      return false;
    }

    const compilation = compile(expression);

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
      (expression) => compile(expression, 'WRITE_TIME').isValid,
    ),
    evaluation: isAggregating ? 'STORED' : (formulaEvaluation ?? 'QUERY_TIME'),
    compileExpression: (expression) => compile(expression, formulaEvaluation),
    isAggregatingExpression,
  };
};
