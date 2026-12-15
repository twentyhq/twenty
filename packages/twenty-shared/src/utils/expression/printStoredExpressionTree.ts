import { printExpressionNode } from '@/expression/utils/printExpressionNode';
import { parseStoredExpressionTree } from '@/expression/utils/parseStoredExpressionTree';
import { type StoredExpressionTree } from '@/types/StoredExpressionTree';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { buildExpressionFieldPrinter } from '@/utils/expression/buildExpressionFieldPrinter';
import { isDefined } from '@/utils/validation/isDefined';

export const printStoredExpressionTree = ({
  tree,
  fields,
}: {
  tree?: StoredExpressionTree | null;
  fields: ExpressionFieldDescriptor[];
}): string | undefined => {
  const node = parseStoredExpressionTree({ tree });

  return isDefined(node)
    ? printExpressionNode({
        node,
        printField: buildExpressionFieldPrinter({ fields }),
      })
    : undefined;
};
