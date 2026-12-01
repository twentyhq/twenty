import { type ValidationRuleFieldDescriptor } from '@/types/ValidationRuleFieldDescriptor';
import { compileFormulaExpression } from '@/utils/formula/compileFormulaExpression';

export const isFormulaExpressionComputableOnWrite = ({
  expression,
  fields,
}: {
  expression: string;
  fields: ValidationRuleFieldDescriptor[];
}): boolean =>
  compileFormulaExpression({ expression, fields, evaluation: 'WRITE_TIME' })
    .isValid;
