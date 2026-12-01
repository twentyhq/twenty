import { type ValidationRuleFieldDescriptor } from '@/types/ValidationRuleFieldDescriptor';
import { compileFormulaExpression } from '@/utils/formula/compileFormulaExpression';

// True when the record alone decides the value, so its own write can compute it
export const isFormulaExpressionComputableOnWrite = ({
  expression,
  fields,
}: {
  expression: string;
  fields: ValidationRuleFieldDescriptor[];
}): boolean =>
  compileFormulaExpression({ expression, fields, evaluation: 'WRITE_TIME' })
    .isValid;
