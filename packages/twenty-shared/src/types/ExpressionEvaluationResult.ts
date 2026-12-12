import { type ExpressionErrorCode } from './ExpressionErrorCode';

export type ExpressionEvaluationResult =
  | { status: 'evaluated'; value: unknown }
  | {
      status: 'errored';
      errorMessage: string;
      errorCode?: ExpressionErrorCode;
    };
