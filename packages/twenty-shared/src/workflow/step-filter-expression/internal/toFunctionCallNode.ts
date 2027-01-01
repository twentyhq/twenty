import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionFunctionName } from '@/types/ExpressionFunctionName';
import { type ExpressionInternalFunctionName } from '@/types/ExpressionInternalFunctionName';

export const toFunctionCallNode = ({
  functionName,
  functionArguments,
}: {
  functionName: ExpressionFunctionName | ExpressionInternalFunctionName;
  functionArguments: ExpressionNode[];
}): ExpressionNode => ({
  type: 'FUNCTION_CALL',
  functionName,
  arguments: functionArguments,
});
