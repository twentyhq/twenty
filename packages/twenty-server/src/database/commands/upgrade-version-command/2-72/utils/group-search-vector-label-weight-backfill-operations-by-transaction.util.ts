import { isDefined } from 'twenty-shared/utils';

import { type SearchVectorLabelWeightBackfillOperation } from 'src/database/commands/upgrade-version-command/2-72/utils/build-search-vector-label-weight-backfill-operations.util';
import { type SearchVectorTableState } from 'src/database/commands/upgrade-version-command/2-72/utils/read-search-vector-table-state-by-table-name.util';
import { SEARCH_VECTOR_OWN_TRANSACTION_ESTIMATED_ROW_COUNT } from 'src/database/commands/upgrade-version-command/2-72/utils/search-vector-own-transaction-estimated-row-count.constant';
import { type UniversalUpdateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';

export const groupSearchVectorLabelWeightBackfillOperationsByTransaction = ({
  operations,
  searchVectorTableStateByTableName,
}: {
  operations: SearchVectorLabelWeightBackfillOperation[];
  searchVectorTableStateByTableName: Map<string, SearchVectorTableState>;
}): UniversalUpdateFieldAction[][] => {
  const pendingOperations = operations.flatMap(({ tableName, action }) => {
    const searchVectorTableState =
      searchVectorTableStateByTableName.get(tableName);

    return isDefined(searchVectorTableState) &&
      !searchVectorTableState.isLabelWeighted
      ? [
          {
            action,
            estimatedRowCount: searchVectorTableState.estimatedRowCount,
          },
        ]
      : [];
  });

  const smallTableActions = pendingOperations
    .filter(
      ({ estimatedRowCount }) =>
        estimatedRowCount < SEARCH_VECTOR_OWN_TRANSACTION_ESTIMATED_ROW_COUNT,
    )
    .map(({ action }) => action);

  const bigTableTransactions = pendingOperations
    .filter(
      ({ estimatedRowCount }) =>
        estimatedRowCount >= SEARCH_VECTOR_OWN_TRANSACTION_ESTIMATED_ROW_COUNT,
    )
    .map(({ action }) => [action]);

  return smallTableActions.length > 0
    ? [smallTableActions, ...bigTableTransactions]
    : bigTableTransactions;
};
