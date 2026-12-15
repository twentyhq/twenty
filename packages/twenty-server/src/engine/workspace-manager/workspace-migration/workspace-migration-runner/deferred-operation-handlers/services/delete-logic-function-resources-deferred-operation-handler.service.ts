import { Inject, Injectable } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import {
  FileStorageException,
  FileStorageExceptionCode,
} from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { LOGIC_FUNCTION_DRIVER_FACTORY_TOKEN } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-driver-factory.token';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { getLogicFunctionSubfolderForFromSource } from 'src/engine/metadata-modules/logic-function/utils/get-logic-function-subfolder-for-from-source';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { DeferredWorkspaceOperationHandlerDecorator } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/decorators/deferred-workspace-operation-handler.decorator';
import { type DeferredWorkspaceOperationHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/interfaces/deferred-workspace-operation-handler.interface';
import { type DeferredWorkspaceOperationOutcome } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-outcome.type';
import { type DeferredWorkspaceOperationExecutionArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-execution-args.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

import type { LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';

@Injectable()
@DeferredWorkspaceOperationHandlerDecorator('delete_logicFunctionResources')
export class DeleteLogicFunctionResourcesDeferredOperationHandlerService implements DeferredWorkspaceOperationHandler<'delete_logicFunctionResources'> {
  readonly metadataNamesToLoad = ['logicFunction' as const];

  constructor(
    private readonly fileStorageService: FileStorageService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @Inject(LOGIC_FUNCTION_DRIVER_FACTORY_TOKEN)
    private readonly logicFunctionDriverFactory: LogicFunctionDriverFactory,
  ) {}

  async execute({
    workspaceId,
    payload: { flatLogicFunction },
  }: DeferredWorkspaceOperationExecutionArgs<
    DeferredWorkspaceOperationPayload<'delete_logicFunctionResources'>
  >): Promise<DeferredWorkspaceOperationOutcome> {
    const owningApplication = await this.findInstalledOwningApplication({
      workspaceId,
      flatLogicFunction,
    });

    const results = await Promise.allSettled([
      ...(isDefined(owningApplication)
        ? [
            this.fileStorageService.deleteFolder({
              workspaceId,
              applicationUniversalIdentifier:
                owningApplication.universalIdentifier,
              fileFolder: FileFolder.Source,
              folderPath: getLogicFunctionSubfolderForFromSource(
                flatLogicFunction.id,
              ),
            }),
            this.fileStorageService.deleteFile({
              workspaceId,
              applicationUniversalIdentifier:
                owningApplication.universalIdentifier,
              applicationId: owningApplication.id,
              fileFolder: FileFolder.BuiltLogicFunction,
              resourcePath: flatLogicFunction.builtHandlerPath,
            }),
          ]
        : []),
      this.logicFunctionDriverFactory
        .getCurrentDriver()
        .delete(flatLogicFunction),
    ]);

    // Files already gone need no cleanup.
    const failure = results.find(
      (result): result is PromiseRejectedResult =>
        result.status === 'rejected' &&
        !(
          result.reason instanceof FileStorageException &&
          result.reason.code === FileStorageExceptionCode.FILE_NOT_FOUND
        ),
    );

    if (isDefined(failure)) {
      throw failure.reason;
    }

    return 'completed';
  }

  // Matched by id: once uninstalled, its files went with it, and an application reinstalled
  // under the same universal identifier owns new files at the same paths.
  private async findInstalledOwningApplication({
    workspaceId,
    flatLogicFunction,
  }: {
    workspaceId: string;
    flatLogicFunction: FlatLogicFunction;
  }) {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    return findActiveFlatApplicationById(
      flatApplicationMaps,
      flatLogicFunction.applicationId,
    );
  }
}
