import {
  type FieldMetadataFormulaEvaluation,
  type ValidationRuleCompilationResult,
} from 'twenty-shared/types';

export type FormulaExpressionCompiler = (args: {
  expression: string;
  evaluation?: FieldMetadataFormulaEvaluation;
}) => ValidationRuleCompilationResult;
