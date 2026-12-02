import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import {
  type FieldMetadataFormulaEvaluation,
  type ValidationRuleCompilationResult,
  type ValidationRuleFieldDescriptor,
} from 'twenty-shared/types';
import {
  compileFormulaExpression,
  isDefined,
  readLruEntry,
  writeLruEntry,
} from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { type FormulaExpressionCompiler } from '@/settings/data-model/fields/forms/formula/types/FormulaExpressionCompiler';
import { analyzeFormulaExpressions } from '@/settings/data-model/fields/forms/formula/utils/analyzeFormulaExpressions';
import { buildFormulaFieldEditorInputs } from '@/settings/data-model/fields/forms/formula/utils/buildFormulaFieldEditorInputs';
import { isAggregatingFormulaExpression } from '@/settings/data-model/fields/forms/formula/utils/isAggregatingFormulaExpression';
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

  const compile: FormulaExpressionCompiler = ({ expression, evaluation }) => {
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

  const analysis = analyzeFormulaExpressions({
    formula,
    formulaCurrencyCode,
    formulaEvaluation,
    fields,
    compile,
  });

  return {
    fields,
    editorFields,
    ...analysis,
    compileExpression: (expression) =>
      compile({ expression, evaluation: formulaEvaluation }),
    isAggregatingExpression: (expression) =>
      isAggregatingFormulaExpression({ expression, fields, compile }),
  };
};
