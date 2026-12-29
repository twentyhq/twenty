import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { mapExpressionNodeChildren } from '@/expression/utils/internal/mapExpressionNodeChildren';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { isDefined } from '@/utils/validation/isDefined';

const findField = ({
  fields,
  name,
}: {
  fields: ExpressionFieldDescriptor[] | undefined;
  name: string | undefined;
}) => fields?.find((field) => field.name === name);

const toFieldNode = ({
  path,
  fields,
}: {
  path: string;
  fields: ExpressionFieldDescriptor[];
}): ExpressionFieldNode | undefined => {
  const [rootSegment, ...memberSegments] = path.split('.');

  if (rootSegment === EXPRESSION_PREVIOUS_VARIABLE_NAME) {
    const fieldNode = toFieldNode({ path: memberSegments.join('.'), fields });

    return isDefined(fieldNode)
      ? { ...fieldNode, isPreviousValue: true }
      : undefined;
  }

  const rootField = findField({ fields, name: rootSegment });
  const [memberSegment, subFieldName] = memberSegments;

  if (!isDefined(rootField)) {
    return undefined;
  }

  if (!isDefined(rootField.relationTargetFields) || !isDefined(memberSegment)) {
    return {
      type: 'FIELD',
      fieldUniversalIdentifier: rootField.universalIdentifier,
      ...(isDefined(memberSegment) ? { subFieldName: memberSegment } : {}),
    };
  }

  const targetField = findField({
    fields: rootField.relationTargetFields,
    name: memberSegment,
  });

  return isDefined(targetField)
    ? {
        type: 'FIELD',
        relationFieldUniversalIdentifier: rootField.universalIdentifier,
        fieldUniversalIdentifier: targetField.universalIdentifier,
        ...(isDefined(subFieldName) ? { subFieldName } : {}),
      }
    : undefined;
};

// A path naming no field is kept as written, so the expression still reports it as unknown
export const resolveExpressionFieldReferences = ({
  node,
  fields,
  recordVariableName,
}: {
  node: ExpressionNode;
  fields: ExpressionFieldDescriptor[];
  recordVariableName?: string;
}): ExpressionNode => {
  const resolve = (childNode: ExpressionNode) =>
    resolveExpressionFieldReferences({
      node: childNode,
      fields,
      recordVariableName,
    });

  switch (node.type) {
    case 'VARIABLE':
      if (isDefined(recordVariableName)) {
        const [variableName, ...fieldPath] = node.path.split('.');
        const fieldNode =
          variableName === recordVariableName
            ? toFieldNode({ path: fieldPath.join('.'), fields })
            : undefined;

        return isDefined(fieldNode)
          ? { ...fieldNode, record: recordVariableName }
          : node;
      }

      return node.path === EXPRESSION_NOW_VARIABLE_NAME
        ? node
        : (toFieldNode({ path: node.path, fields }) ?? node);
    default:
      return mapExpressionNodeChildren({ node, mapChild: resolve });
  }
};
