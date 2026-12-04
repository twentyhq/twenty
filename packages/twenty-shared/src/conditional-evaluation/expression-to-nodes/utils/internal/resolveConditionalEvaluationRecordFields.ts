import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import { type ConditionalEvaluationParseResult } from '@/conditional-evaluation/expression-to-nodes/types/ConditionalEvaluationParseResult';
import { listConditionalEvaluationNodes } from '@/conditional-evaluation/validate/utils/listConditionalEvaluationNodes';
import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionNodeParseResult } from '@/expression/types/ExpressionNodeParseResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { resolveExpressionIdentifierPath } from '@/utils/expression/resolveExpressionIdentifierPath';
import { isDefined } from '@/utils/validation/isDefined';

type RecordFieldResolution =
  | { isValid: true; fieldNode: ExpressionFieldNode }
  | Extract<ExpressionNodeParseResult, { isValid: false }>;

const resolveRecordField = ({
  record,
  fieldName,
  memberNames,
  fields,
}: {
  record: string;
  fieldName: string;
  memberNames: string[];
  fields: ExpressionFieldDescriptor[];
}): RecordFieldResolution => {
  const field = fields.find(({ name }) => name === fieldName);

  if (
    !isDefined(field) ||
    fieldName === EXPRESSION_NOW_VARIABLE_NAME ||
    fieldName === EXPRESSION_PREVIOUS_VARIABLE_NAME
  ) {
    return {
      isValid: false,
      errorMessage: `Unknown field "${fieldName}"`,
      errorCode: 'UNKNOWN_FIELD',
      errorParams: { fieldName },
    };
  }

  const resolution = resolveExpressionIdentifierPath({
    path: [fieldName, ...memberNames].join('.'),
    fields,
  });

  if (!resolution.isResolved) {
    const { errorMessage, errorCode, errorParams } = resolution;

    return { isValid: false, errorMessage, errorCode, errorParams };
  }

  const { bindings, toManyRelationName } = resolution;

  if (isDefined(toManyRelationName)) {
    return {
      isValid: false,
      errorMessage: `"${toManyRelationName}" is not a to-one relation`,
      errorCode: 'NOT_A_TO_ONE_RELATION',
      errorParams: { fieldName: toManyRelationName },
    };
  }

  const [memberName, relationSubFieldName] = memberNames;
  const relationTargetFieldUniversalIdentifier =
    bindings[`${fieldName}.${memberName}`];

  if (!isDefined(relationTargetFieldUniversalIdentifier)) {
    return {
      isValid: true,
      fieldNode: {
        type: 'FIELD',
        record,
        fieldUniversalIdentifier: field.universalIdentifier,
        ...(isDefined(memberName) && { subFieldName: memberName }),
      },
    };
  }

  return {
    isValid: true,
    fieldNode: {
      type: 'FIELD',
      record,
      relationFieldUniversalIdentifier: field.universalIdentifier,
      fieldUniversalIdentifier: relationTargetFieldUniversalIdentifier,
      ...(isDefined(relationSubFieldName) && {
        subFieldName: relationSubFieldName,
      }),
    },
  };
};

const replaceRecordPaths = ({
  node,
  fieldNodeByPath,
}: {
  node: ConditionalEvaluationNode;
  fieldNodeByPath: Map<string, ExpressionFieldNode>;
}): ConditionalEvaluationNode => {
  const replace = (childNode: ConditionalEvaluationNode) =>
    replaceRecordPaths({ node: childNode, fieldNodeByPath });

  switch (node.type) {
    case 'LITERAL':
    case 'FIELD':
      return node;
    case 'VARIABLE':
      return fieldNodeByPath.get(node.path) ?? node;
    case 'COMPARISON':
      return { ...node, left: replace(node.left), right: replace(node.right) };
    case 'GROUP':
      return { ...node, children: node.children.map(replace) };
    case 'NOT':
      return { ...node, child: replace(node.child) };
    case 'FUNCTION_CALL':
      return { ...node, arguments: node.arguments.map(replace) };
  }
};

export const resolveConditionalEvaluationRecordFields = ({
  node,
  fields,
  recordVariables,
}: {
  node: ConditionalEvaluationNode;
  fields: ExpressionFieldDescriptor[];
  recordVariables: readonly string[];
}): ConditionalEvaluationParseResult => {
  const fieldNodeByPath = new Map<string, ExpressionFieldNode>();

  for (const listedNode of listConditionalEvaluationNodes({ node })) {
    if (listedNode.type !== 'VARIABLE') {
      continue;
    }

    const [record, fieldName, ...memberNames] = listedNode.path.split('.');

    if (
      !isDefined(record) ||
      !isDefined(fieldName) ||
      !recordVariables.includes(record)
    ) {
      continue;
    }

    const resolution = resolveRecordField({
      record,
      fieldName,
      memberNames,
      fields,
    });

    if (!resolution.isValid) {
      return resolution;
    }

    fieldNodeByPath.set(listedNode.path, resolution.fieldNode);
  }

  return { isValid: true, node: replaceRecordPaths({ node, fieldNodeByPath }) };
};
