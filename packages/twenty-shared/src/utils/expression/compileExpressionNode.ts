import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionBindings } from '@/types/ExpressionBindings';
import { type ExpressionCompilationResult } from '@/types/ExpressionCompilationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { buildExpressionFieldPrinter } from '@/utils/expression/buildExpressionFieldPrinter';
import { findExpressionAggregationError } from '@/utils/expression/findExpressionAggregationError';
import { getExpressionArgumentCountError } from '@/utils/expression/getExpressionArgumentCountError';
import { findExpressionInternalFunctionError } from '@/utils/expression/internal/findExpressionInternalFunctionError';
import { getExpressionNodeStructureError } from '@/utils/expression/internal/getExpressionNodeStructureError';
import { listNamedExpressionNodePaths } from '@/utils/expression/internal/listNamedExpressionNodePaths';
import { toNamedExpressionNode } from '@/utils/expression/internal/toNamedExpressionNode';
import { resolveExpressionIdentifierPath } from '@/utils/expression/resolveExpressionIdentifierPath';
import { isDefined } from '@/utils/validation/isDefined';

// Checks a tree as compileExpression checks its printed text, without printing it
export const compileExpressionNode = ({
  node,
  fields,
  variableRootNames = [],
  shouldAllowPreviousRelationId = false,
  shouldAllowInternalFunctions = false,
}: {
  node: ExpressionNode;
  fields: ExpressionFieldDescriptor[];
  // Context roots a VARIABLE node may read, such as the event of a trigger
  variableRootNames?: string[];
  shouldAllowPreviousRelationId?: boolean;
  shouldAllowInternalFunctions?: boolean;
}): ExpressionCompilationResult => {
  const printField = buildExpressionFieldPrinter({ fields });
  const structureError = getExpressionNodeStructureError({
    node,
    fields,
    variableRootNames,
    printField,
  });

  if (isDefined(structureError)) {
    return { isValid: false, ...structureError };
  }

  const namedNode = toNamedExpressionNode({ node, printField });
  const internalFunctionError = shouldAllowInternalFunctions
    ? undefined
    : findExpressionInternalFunctionError(namedNode);

  if (isDefined(internalFunctionError)) {
    return { isValid: false, ...internalFunctionError };
  }

  const argumentCountError = getExpressionArgumentCountError(namedNode);

  if (isDefined(argumentCountError)) {
    return {
      isValid: false,
      errorCode: 'WRONG_ARGUMENT_COUNT',
      ...argumentCountError,
    };
  }

  let bindings: ExpressionBindings = {};
  const toManyRelationNameByPath = new Map<string, string>();

  for (const path of listNamedExpressionNodePaths(namedNode)) {
    const resolution = resolveExpressionIdentifierPath({
      path,
      fields,
      variableRootNames,
      shouldAllowPreviousRelationId,
    });

    if (!resolution.isResolved) {
      return {
        isValid: false,
        errorMessage: resolution.errorMessage,
        errorCode: resolution.errorCode,
        errorParams: resolution.errorParams,
      };
    }

    bindings = { ...bindings, ...resolution.bindings };

    if (isDefined(resolution.toManyRelationName)) {
      toManyRelationNameByPath.set(path, resolution.toManyRelationName);
    }
  }

  const aggregationError = findExpressionAggregationError({
    node: namedNode,
    toManyRelationNameByPath,
    shouldAllowAggregates: false,
  });

  if (isDefined(aggregationError)) {
    return { isValid: false, ...aggregationError };
  }

  return { isValid: true, bindings };
};
