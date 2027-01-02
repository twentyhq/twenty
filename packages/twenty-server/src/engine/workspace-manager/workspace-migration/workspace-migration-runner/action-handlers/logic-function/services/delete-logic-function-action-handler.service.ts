import { Injectable } from '@nestjs/common';

import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';

import { WorkspaceMigrationActionRunnerContext } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteLogicFunctionActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'logicFunction',
) {
  protected override getDeferredOperations({
    flatAction,
    allFlatEntityMaps,
  }: WorkspaceMigrationActionRunnerContext<
    AllFlatWorkspaceMigrationAction<'delete', 'logicFunction'>
  >) {
    return [
      {
        name: 'delete_logicFunctionResources' as const,
        payload: {
          flatLogicFunction: findFlatEntityByIdInFlatEntityMapsOrThrow({
            flatEntityMaps: allFlatEntityMaps.flatLogicFunctionMaps,
            flatEntityId: flatAction.entityId,
          }),
        },
      },
    ];
  }
}
