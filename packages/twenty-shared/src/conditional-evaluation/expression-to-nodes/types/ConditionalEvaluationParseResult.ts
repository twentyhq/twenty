import { type ConditionalEvaluationValidationResult } from '@/conditional-evaluation/validate/types/ConditionalEvaluationValidationResult';
import { type ExpressionNodeParseResult } from '@/expression/types/ExpressionNodeParseResult';

export type ConditionalEvaluationParseResult =
  | ConditionalEvaluationValidationResult
  | Extract<ExpressionNodeParseResult, { isValid: false }>;
