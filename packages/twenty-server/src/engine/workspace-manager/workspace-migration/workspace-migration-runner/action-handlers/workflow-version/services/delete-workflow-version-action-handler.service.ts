import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import {
  FlatDeleteWorkflowVersionAction,
  UniversalDeleteWorkflowVersionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/workflow-version/types/workspace-migration-workflow-version-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  type WorkspaceMigrationFlatActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteWorkflowVersionActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'workflowVersion',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteWorkflowVersionAction>,
  ): Promise<FlatDeleteWorkflowVersionAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  protected override getDeferredOperations({
    flatAction,
    allFlatEntityMaps,
  }: WorkspaceMigrationFlatActionRunnerContext<FlatDeleteWorkflowVersionAction>) {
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
