import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceMigrationActionRunnerContext } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteWorkflowVersionActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'workflowVersion',
) {
  protected override getDeferredOperations({
    flatAction,
    allFlatEntityMaps,
  }: WorkspaceMigrationActionRunnerContext<
    AllFlatWorkspaceMigrationAction<'delete', 'workflowVersion'>
  >) {
    const coreWorkflowId = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: flatAction.entityId,
      flatEntityMaps: allFlatEntityMaps.flatWorkflowVersionMaps,
    })?.coreWorkflowId;

    if (!isDefined(coreWorkflowId)) {
      return [];
    }

    return [
      {
        name: 'delete_workflowRuns' as const,
        payload: { coreWorkflowId, coreWorkflowVersionId: flatAction.entityId },
      },
    ];
  }
}
