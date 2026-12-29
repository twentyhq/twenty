import { type ExpressionNode } from '@/expression/types/ExpressionNode';

export const mapExpressionNodeChildren = ({
  node,
  mapChild,
}: {
  node: ExpressionNode;
  mapChild: (childNode: ExpressionNode) => ExpressionNode;
}): ExpressionNode => {
  switch (node.type) {
    case 'LITERAL':
    case 'VARIABLE':
    case 'FIELD':
      return node;
    case 'COMPARISON':
    case 'ARITHMETIC':
    case 'CONCATENATION':
      return {
        ...node,
        left: mapChild(node.left),
        right: mapChild(node.right),
      };
    case 'GROUP':
      return { ...node, children: node.children.map(mapChild) };
    case 'NOT':
      return { ...node, child: mapChild(node.child) };
    case 'UNARY':
      return { ...node, operand: mapChild(node.operand) };
    case 'FUNCTION_CALL':
      return { ...node, arguments: node.arguments.map(mapChild) };
    case 'LIST':
      return { ...node, items: node.items.map(mapChild) };
    case 'IN':
      return {
        ...node,
        value: mapChild(node.value),
        list: mapChild(node.list),
      };
    case 'MEMBER':
      return { ...node, object: mapChild(node.object) };
  }
};
