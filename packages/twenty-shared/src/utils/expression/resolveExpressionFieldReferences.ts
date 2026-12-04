import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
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
    const [fieldName, subFieldName] = memberSegments;
    const field = findField({ fields, name: fieldName });

    return isDefined(field)
      ? {
          type: 'FIELD',
          fieldUniversalIdentifier: field.universalIdentifier,
          ...(isDefined(subFieldName) ? { subFieldName } : {}),
          isPreviousValue: true,
        }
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

const toRecordVariableFieldNode = ({
  path,
  fields,
  recordVariableNames,
}: {
  path: string;
  fields: ExpressionFieldDescriptor[];
  recordVariableNames: readonly string[];
}): ExpressionFieldNode | undefined => {
  const [recordVariableName, ...fieldSegments] = path.split('.');

  if (
    !isDefined(recordVariableName) ||
    !recordVariableNames.includes(recordVariableName) ||
    fieldSegments.length === 0
  ) {
    return undefined;
  }

  const fieldNode = toFieldNode({ path: fieldSegments.join('.'), fields });

  return isDefined(fieldNode)
    ? { ...fieldNode, record: recordVariableName }
    : undefined;
};

// A path naming no field is kept as written, so the expression still reports it as unknown.
// With recordVariableNames, fields are only read through those variables (currentRecord.stage), never by bare name.
export const resolveExpressionFieldReferences = ({
  node,
  fields,
  recordVariableNames,
}: {
  node: ExpressionNode;
  fields: ExpressionFieldDescriptor[];
  recordVariableNames?: readonly string[];
}): ExpressionNode => {
  const resolve = (childNode: ExpressionNode) =>
    resolveExpressionFieldReferences({
      node: childNode,
      fields,
      recordVariableNames,
    });

  switch (node.type) {
    case 'VARIABLE':
      if (isDefined(recordVariableNames)) {
        return (
          toRecordVariableFieldNode({
            path: node.path,
            fields,
            recordVariableNames,
          }) ?? node
        );
      }

      return node.path === EXPRESSION_NOW_VARIABLE_NAME
        ? node
        : (toFieldNode({ path: node.path, fields }) ?? node);
    case 'LITERAL':
    case 'FIELD':
      return node;
    case 'COMPARISON':
    case 'ARITHMETIC':
    case 'CONCATENATION':
      return { ...node, left: resolve(node.left), right: resolve(node.right) };
    case 'GROUP':
      return { ...node, children: node.children.map(resolve) };
    case 'NOT':
      return { ...node, child: resolve(node.child) };
    case 'UNARY':
      return { ...node, operand: resolve(node.operand) };
    case 'FUNCTION_CALL':
      return { ...node, arguments: node.arguments.map(resolve) };
    case 'LIST':
      return { ...node, items: node.items.map(resolve) };
    case 'IN':
      return { ...node, value: resolve(node.value), list: resolve(node.list) };
    case 'MEMBER':
      return { ...node, object: resolve(node.object) };
  }
};
