import {
  type FieldMetadataFormulaEvaluation,
  type ExpressionCompilationResult,
} from 'twenty-shared/types';

export type FormulaExpressionCompiler = (args: {
  expression: string;
  evaluation?: FieldMetadataFormulaEvaluation;
}) => ExpressionCompilationResult;
