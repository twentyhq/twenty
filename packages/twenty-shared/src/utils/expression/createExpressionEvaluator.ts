import { type Expression } from 'expr-eval-fork';

import { type ExpressionEvaluationResult } from '@/types/ExpressionEvaluationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { CustomError } from '@/utils/errors/CustomError';
import { buildExpressionEvaluationContext } from '@/utils/expression/buildExpressionEvaluationContext';
import { runWithExpressionNow } from '@/utils/expression/internal/runWithExpressionNow';
import { parseExpression } from '@/utils/expression/parseExpression';

type ExpressionEvaluator = (params: {
  record: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
  now: string;
}) => ExpressionEvaluationResult;

const toErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const tryParseExpression = (
  expression: string,
):
  | { isValid: true; parsedExpression: Expression }
  | { isValid: false; errorMessage: string } => {
  try {
    return {
      isValid: true,
      parsedExpression: parseExpression(expression),
    };
  } catch (error) {
    return { isValid: false, errorMessage: toErrorMessage(error) };
  }
};

// TODO(@FelixMalfait): evaluate the tree, and drop this text evaluation, once validation rules and trigger conditions are stored as trees
export const createExpressionEvaluator = ({
  expression,
  fields,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
}): ExpressionEvaluator => {
  const parsing = tryParseExpression(expression);

  if (!parsing.isValid) {
    const { errorMessage } = parsing;

    return () => ({ status: 'errored', errorMessage });
  }

  const { parsedExpression } = parsing;

  const identifierPaths = parsedExpression.variables({ withMembers: true });
  const fieldByName = new Map(fields.map((field) => [field.name, field]));

  return ({ record, previousRecord, now }) => {
    try {
      const value: unknown = runWithExpressionNow({
        now,
        run: () =>
          parsedExpression.evaluate(
            buildExpressionEvaluationContext({
              record,
              previousRecord,
              fieldByName,
              identifierPaths,
              now,
            }),
          ),
      });

      return { status: 'evaluated', value };
    } catch (error) {
      if (
        error instanceof CustomError &&
        (error.code === 'INVALID_DATE_UNIT' ||
          error.code === 'INVALID_DATE_PART')
      ) {
        return {
          status: 'errored',
          errorMessage: error.message,
          errorCode: error.code,
        };
      }

      return { status: 'errored', errorMessage: toErrorMessage(error) };
    }
  };
};
