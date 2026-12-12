import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type FieldMetadataFormula } from '@/types/FieldMetadataFormula';
import { listStoredExpressionTreeFieldNodes } from '@/utils/expression/listStoredExpressionTreeFieldNodes';

export const listFieldMetadataFormulaFieldNodes = ({
  formula,
}: {
  formula?: Partial<
    Pick<FieldMetadataFormula, 'tree' | 'currencyCodeTree'>
  > | null;
}): ExpressionFieldNode[] =>
  [formula?.tree, formula?.currencyCodeTree].flatMap((tree) =>
    listStoredExpressionTreeFieldNodes({ tree }),
  );
