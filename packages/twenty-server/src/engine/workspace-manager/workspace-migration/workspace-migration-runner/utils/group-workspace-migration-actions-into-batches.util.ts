import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

const isRelationFieldPair = (
  firstAction: AllUniversalWorkspaceMigrationAction,
  action: AllUniversalWorkspaceMigrationAction,
): boolean =>
  firstAction.type === 'create' &&
  firstAction.metadataName === 'fieldMetadata' &&
  action.type === 'create' &&
  action.metadataName === 'fieldMetadata' &&
  firstAction.flatEntity.relationTargetFieldMetadataUniversalIdentifier ===
    action.flatEntity.universalIdentifier;

const canJoinBatch = ({
  batch,
  action,
  isInsertBatchingEnabled,
}: {
  batch: AllUniversalWorkspaceMigrationAction[];
  action: AllUniversalWorkspaceMigrationAction;
  isInsertBatchingEnabled: boolean;
}): boolean => {
  const [firstAction] = batch;

  if (
    firstAction.type !== 'create' ||
    action.type !== 'create' ||
    firstAction.metadataName !== action.metadataName
  ) {
    return false;
  }

  if (isInsertBatchingEnabled) {
    return true;
  }

  return batch.length === 1 && isRelationFieldPair(firstAction, action);
};

export const groupWorkspaceMigrationActionsIntoBatches = ({
  actions,
  isInsertBatchingEnabled,
}: {
  actions: AllUniversalWorkspaceMigrationAction[];
  isInsertBatchingEnabled: boolean;
}): AllUniversalWorkspaceMigrationAction[][] => {
  const batches: AllUniversalWorkspaceMigrationAction[][] = [];

  for (const action of actions) {
    const lastBatch = batches[batches.length - 1];

    if (
      isDefined(lastBatch) &&
      canJoinBatch({ batch: lastBatch, action, isInsertBatchingEnabled })
    ) {
      lastBatch.push(action);
    } else {
      batches.push([action]);
    }
  }

  return batches;
};
