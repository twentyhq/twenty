import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { mapExpressionNodeChildren } from '@/expression/utils/internal/mapExpressionNodeChildren';
import { isDefined } from '@/utils/validation/isDefined';

// The tree the parser would build from the printed text: a field of the evaluated record, and a member read on it, is one named path
export const toNamedExpressionNode = ({
  node,
  printField,
}: {
  node: ExpressionNode;
  printField: (fieldNode: ExpressionFieldNode) => string;
}): ExpressionNode => {
  const toNamedNode = (childNode: ExpressionNode) =>
    toNamedExpressionNode({ node: childNode, printField });

  if (node.type === 'FIELD') {
    return isDefined(node.record)
      ? node
      : { type: 'VARIABLE', path: printField(node) };
  }

  if (node.type === 'MEMBER') {
    const object = toNamedNode(node.object);

    return object.type === 'VARIABLE'
      ? { type: 'VARIABLE', path: `${object.path}.${node.property}` }
      : { ...node, object };
  }

  return mapExpressionNodeChildren({ node, mapChild: toNamedNode });
};
