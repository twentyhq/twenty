import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import { printExpressionNode } from '@/expression/utils/printExpressionNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { buildExpressionFieldPrinter } from '@/utils/expression/buildExpressionFieldPrinter';

export const printConditionalEvaluationNode = ({
  node,
  fields,
}: {
  node: ConditionalEvaluationNode;
  fields: ExpressionFieldDescriptor[];
}): string =>
  printExpressionNode({
    node,
    printField: buildExpressionFieldPrinter({ fields }),
  });
