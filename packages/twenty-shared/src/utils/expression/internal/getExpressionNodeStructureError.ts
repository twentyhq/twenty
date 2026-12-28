import { CONDITIONAL_EVALUATION_IDENTIFIER_PATTERN } from '@/conditional-evaluation/validate/constants/ConditionalEvaluationIdentifierPattern';
import { CONDITIONAL_EVALUATION_VARIABLE_PATH_PATTERN } from '@/conditional-evaluation/validate/constants/ConditionalEvaluationVariablePathPattern';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { getExpressionNodeChildren } from '@/expression/utils/internal/getExpressionNodeChildren';
import { isExpressionPrefixFunctionName } from '@/expression/utils/internal/isExpressionPrefixFunctionName';
import { type ExpressionErrorCode } from '@/types/ExpressionErrorCode';
import { type ExpressionErrorParams } from '@/types/ExpressionErrorParams';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { toNamedExpressionNode } from '@/utils/expression/internal/toNamedExpressionNode';
import { isExpressionReservedName } from '@/utils/expression/isExpressionReservedName';
import { listExpressionFieldNodes } from '@/utils/expression/listExpressionFieldNodes';
import { isDefined } from '@/utils/validation/isDefined';

type ExpressionNodeStructureError = {
  errorMessage: string;
  errorCode: ExpressionErrorCode;
  errorParams?: ExpressionErrorParams;
};

const findUnprintableToken = (node: ExpressionNode): string | undefined => {
  if (
    node.type === 'VARIABLE' &&
    !CONDITIONAL_EVALUATION_VARIABLE_PATH_PATTERN.test(node.path)
  ) {
    return node.path;
  }

  if (
    node.type === 'FUNCTION_CALL' &&
    (!CONDITIONAL_EVALUATION_IDENTIFIER_PATTERN.test(node.functionName) ||
      (isExpressionPrefixFunctionName(node.functionName) &&
        node.arguments.length !== 1))
  ) {
    return node.functionName;
  }

  if (node.type === 'VARIABLE') {
    const operatorSegment = node.path
      .split('.')
      .slice(1)
      .find((segment) =>
        isExpressionReservedName({ name: segment, isMember: true }),
      );

    if (isDefined(operatorSegment)) {
      return operatorSegment;
    }
  }

  if (
    node.type === 'MEMBER' &&
    (!CONDITIONAL_EVALUATION_IDENTIFIER_PATTERN.test(node.property) ||
      isExpressionReservedName({ name: node.property, isMember: true }))
  ) {
    return `.${node.property}`;
  }

  return getExpressionNodeChildren(node)
    .map(findUnprintableToken)
    .find(isDefined);
};

const hasEmptyGroup = (node: ExpressionNode): boolean =>
  (node.type === 'GROUP' && node.children.length === 0) ||
  getExpressionNodeChildren(node).some(hasEmptyGroup);

export const getExpressionNodeStructureError = ({
  node,
  fields,
  variableRootNames,
  printField,
}: {
  node: ExpressionNode;
  fields: ExpressionFieldDescriptor[];
  variableRootNames: string[];
  printField: (fieldNode: ExpressionFieldNode) => string;
}): ExpressionNodeStructureError | undefined => {
  if (hasEmptyGroup(node)) {
    return {
      errorMessage: 'Expression is incomplete',
      errorCode: 'INCOMPLETE_EXPRESSION',
    };
  }

  const fieldByUniversalIdentifier = new Map(
    fields.map((field) => [field.universalIdentifier, field]),
  );
  const recordFieldNodes = listExpressionFieldNodes(node).filter(
    (fieldNode): fieldNode is ExpressionFieldNode & { record: string } =>
      isDefined(fieldNode.record),
  );
  const unknownRecordRootName = recordFieldNodes
    .map((fieldNode) => fieldNode.record.split('.')[0] ?? '')
    .find((rootName) => !variableRootNames.includes(rootName));

  if (isDefined(unknownRecordRootName)) {
    return {
      errorMessage: `Unknown field "${unknownRecordRootName}"`,
      errorCode: 'UNKNOWN_FIELD',
      errorParams: { fieldName: unknownRecordRootName },
    };
  }

  const isKnownField = ({
    fieldUniversalIdentifier,
    relationFieldUniversalIdentifier,
  }: Pick<
    ExpressionFieldNode,
    'fieldUniversalIdentifier' | 'relationFieldUniversalIdentifier'
  >): boolean => {
    if (!isDefined(relationFieldUniversalIdentifier)) {
      return fieldByUniversalIdentifier.has(fieldUniversalIdentifier);
    }

    const relationTargetFields =
      fieldByUniversalIdentifier.get(relationFieldUniversalIdentifier)
        ?.relationTargetFields ?? [];

    return relationTargetFields.some(
      ({ universalIdentifier }) =>
        universalIdentifier === fieldUniversalIdentifier,
    );
  };

  const invalidRecordFieldNode = recordFieldNodes.find(
    (fieldNode) =>
      fieldNode.isPreviousValue === true ||
      !CONDITIONAL_EVALUATION_VARIABLE_PATH_PATTERN.test(fieldNode.record) ||
      !isKnownField(fieldNode),
  );

  if (isDefined(invalidRecordFieldNode)) {
    const fieldName = printField(invalidRecordFieldNode);

    return {
      errorMessage: `Unknown field "${fieldName}"`,
      errorCode: 'UNKNOWN_FIELD',
      errorParams: { fieldName },
    };
  }

  const namedNode = toNamedExpressionNode({ node, printField });
  const unprintableToken = findUnprintableToken(namedNode);

  if (isDefined(unprintableToken)) {
    return {
      errorMessage: `Unexpected "${unprintableToken}"`,
      errorCode: 'INVALID_SYNTAX',
      errorParams: { token: unprintableToken },
    };
  }

  return undefined;
};
