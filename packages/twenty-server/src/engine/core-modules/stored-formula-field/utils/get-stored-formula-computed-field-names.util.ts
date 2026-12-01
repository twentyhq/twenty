import { type StoredFormulaComputationPass } from 'src/engine/core-modules/stored-formula-field/utils/build-stored-formula-column-expressions.util';

export const getStoredFormulaComputedFieldNames = (
  passes: Pick<StoredFormulaComputationPass, 'columnExpressions'>[],
): Set<string> =>
  new Set(
    passes.flatMap(({ columnExpressions }) =>
      columnExpressions.map(({ fieldName }) => fieldName),
    ),
  );
