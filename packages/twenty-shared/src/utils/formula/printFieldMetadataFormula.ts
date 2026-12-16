import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { type FieldMetadataFormula } from '@/types/FieldMetadataFormula';
import { printStoredExpressionTree } from '@/utils/expression/printStoredExpressionTree';
import { getFieldMetadataFormulaCurrencyCodeExpression } from '@/utils/formula/getFieldMetadataFormulaCurrencyCodeExpression';
import { getFieldMetadataFormulaExpression } from '@/utils/formula/getFieldMetadataFormulaExpression';
import { getFieldMetadataFormulaTree } from '@/utils/formula/getFieldMetadataFormulaTree';
import { isDefined } from '@/utils/validation/isDefined';

export const printFieldMetadataFormula = ({
  formula,
  fields,
}: {
  formula?: Partial<FieldMetadataFormula> | null;
  fields: ExpressionFieldDescriptor[];
}): { expression?: string; currencyCodeExpression?: string } => {
  if (!isDefined(getFieldMetadataFormulaTree({ formula }))) {
    return {
      expression: getFieldMetadataFormulaExpression({ formula }),
      currencyCodeExpression: getFieldMetadataFormulaCurrencyCodeExpression({
        formula,
      }),
    };
  }

  return {
    expression: printStoredExpressionTree({ tree: formula?.tree, fields }),
    currencyCodeExpression: printStoredExpressionTree({
      tree: formula?.currencyCodeTree,
      fields,
    }),
  };
};
