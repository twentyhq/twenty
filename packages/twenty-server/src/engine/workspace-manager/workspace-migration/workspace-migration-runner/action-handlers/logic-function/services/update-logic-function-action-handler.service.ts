import { Injectable } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';

import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { WorkspaceMigrationActionRunnerContext } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class UpdateLogicFunctionActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'logicFunction',
) {
  constructor(private readonly fileStorageService: FileStorageService) {
    super();
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<
      AllFlatWorkspaceMigrationAction<'update', 'logicFunction'>
    >,
  ): Promise<void> {
    const { flatAction, workspaceId, allFlatEntityMaps, flatApplication } =
      context;
    const { entityId, update } = flatAction;

    const existingLogicFunction =
      findFlatEntityByIdInFlatEntityMapsOrThrow<FlatLogicFunction>({
        flatEntityMaps: allFlatEntityMaps.flatLogicFunctionMaps,
        flatEntityId: entityId,
      });

    const applicationUniversalIdentifier = flatApplication.universalIdentifier;

    const builtPathChanged =
      isDefined(update.builtHandlerPath) &&
      update.builtHandlerPath !== existingLogicFunction.builtHandlerPath;

    await super.executeForMetadata(context);

    if (builtPathChanged) {
      const deleteFileStart = performance.now();

      await this.fileStorageService.deleteFile({
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.BuiltLogicFunction,
        resourcePath: existingLogicFunction.builtHandlerPath,
      });

      const deleteFileMs = performance.now() - deleteFileStart;

      this.logger.perf(
        `[install-perf] update logicFunction fileStorageService.deleteFile took ${deleteFileMs.toFixed(1)}ms (fnId=${entityId})`,
        UpdateLogicFunctionActionHandlerService.name,
      );
    }
  }
}
