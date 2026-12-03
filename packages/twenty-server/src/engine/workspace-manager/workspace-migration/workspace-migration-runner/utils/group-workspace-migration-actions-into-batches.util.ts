import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const groupWorkspaceMigrationActionsIntoBatches = <
  TAction extends AllUniversalWorkspaceMigrationAction,
>({
  actions,
  isBatchable,
  maxBatchSize,
}: {
  actions: TAction[];
  isBatchable: (action: TAction) => boolean;
  maxBatchSize: number;
}): TAction[][] => {
  const batches: TAction[][] = [];

  for (const action of actions) {
    const lastBatch = batches[batches.length - 1];
    const lastAction = lastBatch?.[lastBatch.length - 1];

    const canJoinLastBatch =
      isDefined(lastBatch) &&
      isDefined(lastAction) &&
      lastBatch.length < maxBatchSize &&
      lastAction.type === action.type &&
      lastAction.metadataName === action.metadataName &&
      isBatchable(lastAction) &&
      isBatchable(action);

    if (canJoinLastBatch) {
      lastBatch.push(action);
    } else {
      batches.push([action]);
    }
  }

  return batches;
};
