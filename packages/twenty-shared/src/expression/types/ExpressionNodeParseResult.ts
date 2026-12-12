import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionErrorCode } from '@/types/ExpressionErrorCode';
import { type ExpressionErrorParams } from '@/types/ExpressionErrorParams';

export type ExpressionNodeParseResult =
  | { isValid: true; node: ExpressionNode }
  | {
      isValid: false;
      errorMessage: string;
      errorCode: ExpressionErrorCode;
      errorParams?: ExpressionErrorParams;
    };
