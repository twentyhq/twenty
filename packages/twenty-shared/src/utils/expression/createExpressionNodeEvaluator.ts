import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionEvaluationResult } from '@/types/ExpressionEvaluationResult';
import { type ExpressionExtraFunctions } from '@/types/ExpressionExtraFunctions';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { buildExpressionEvaluationContext } from '@/utils/expression/buildExpressionEvaluationContext';
import { buildExpressionFieldPrinter } from '@/utils/expression/buildExpressionFieldPrinter';
import { evaluateNamedExpressionNode } from '@/utils/expression/internal/evaluateNamedExpressionNode';
import { getExpressionNodeStructureError } from '@/utils/expression/internal/getExpressionNodeStructureError';
import { listNamedExpressionNodePaths } from '@/utils/expression/internal/listNamedExpressionNodePaths';
import { runWithExpressionNow } from '@/utils/expression/internal/runWithExpressionNow';
import { toErroredExpressionEvaluation } from '@/utils/expression/internal/toErroredExpressionEvaluation';
import { toNamedExpressionNode } from '@/utils/expression/internal/toNamedExpressionNode';
import { isDefined } from '@/utils/validation/isDefined';

type ExpressionNodeEvaluator = (params: {
  record?: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
  now: string;
  variables?: Record<string, unknown>;
}) => ExpressionEvaluationResult;

// Evaluates a tree as createExpressionEvaluator evaluates its printed text, without printing or parsing it
export const createExpressionNodeEvaluator = ({
  node,
  fields,
  variableRootNames = [],
  extraFunctions = {},
}: {
  node: ExpressionNode;
  fields: ExpressionFieldDescriptor[];
  variableRootNames?: string[];
  // Functions only this surface may call: no other surface compiles or evaluates them
  extraFunctions?: ExpressionExtraFunctions;
}): ExpressionNodeEvaluator => {
  const printField = buildExpressionFieldPrinter({ fields });
  const structureError = getExpressionNodeStructureError({
    node,
    fields,
    variableRootNames,
    printField,
  });

  if (isDefined(structureError)) {
    const { errorMessage } = structureError;

    return () => ({ status: 'errored', errorMessage });
  }

  const namedNode = toNamedExpressionNode({ node, printField });
  const variableRootNameSet = new Set(variableRootNames);
  const recordPaths = listNamedExpressionNodePaths(namedNode).filter(
    (path) => !variableRootNameSet.has(path.split('.')[0] ?? ''),
  );
  const fieldByName = new Map(fields.map((field) => [field.name, field]));
  const extraFunctionByName = new Map(Object.entries(extraFunctions));

  return ({ record = {}, previousRecord, now, variables = {} }) => {
    try {
      const value = runWithExpressionNow({
        now,
        run: () =>
          evaluateNamedExpressionNode({
            node: namedNode,
            scope: {
              recordContext: buildExpressionEvaluationContext({
                record,
                previousRecord,
                fieldByName,
                identifierPaths: recordPaths,
                now,
              }),
              variables,
              variableRootNames: variableRootNameSet,
              extraFunctionByName,
              printField,
            },
          }),
      });

      // The parser gives 0 for -0
      return { status: 'evaluated', value: value === 0 ? 0 : value };
    } catch (error) {
      return toErroredExpressionEvaluation(error);
    }
  };
};
