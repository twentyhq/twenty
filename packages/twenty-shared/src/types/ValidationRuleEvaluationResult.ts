import { type ExpressionErrorCode } from './ExpressionErrorCode';

export type ValidationRuleEvaluationResult =
  | { status: 'passed' }
  | { status: 'failed' }
  | {
      status: 'errored';
      errorMessage: string;
      errorCode?: ExpressionErrorCode;
    };
