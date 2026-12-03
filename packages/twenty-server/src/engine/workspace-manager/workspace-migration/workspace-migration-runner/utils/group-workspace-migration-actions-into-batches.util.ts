import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

const canJoinBatch = ({
  batch,
  action,
}: {
  batch: AllUniversalWorkspaceMigrationAction[];
  action: AllUniversalWorkspaceMigrationAction;
}): boolean => {
  const [firstAction] = batch;

  return (
    firstAction.type === 'create' &&
    action.type === 'create' &&
    firstAction.metadataName === action.metadataName
  );
};

export const groupWorkspaceMigrationActionsIntoBatches = (
  actions: AllUniversalWorkspaceMigrationAction[],
): AllUniversalWorkspaceMigrationAction[][] => {
  const batches: AllUniversalWorkspaceMigrationAction[][] = [];

  for (const action of actions) {
    const lastBatch = batches[batches.length - 1];

    if (isDefined(lastBatch) && canJoinBatch({ batch: lastBatch, action })) {
      lastBatch.push(action);
    } else {
      batches.push([action]);
    }
  }

  return batches;
};
