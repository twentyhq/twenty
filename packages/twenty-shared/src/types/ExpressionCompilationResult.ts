import { type ExpressionBindings } from './ExpressionBindings';
import { type ExpressionErrorCode } from './ExpressionErrorCode';
import { type ExpressionErrorParams } from './ExpressionErrorParams';

export type ExpressionCompilationResult =
  | { isValid: true; bindings: ExpressionBindings }
  | {
      isValid: false;
      errorMessage: string;
      errorCode?: ExpressionErrorCode;
      errorParams?: ExpressionErrorParams;
    };
