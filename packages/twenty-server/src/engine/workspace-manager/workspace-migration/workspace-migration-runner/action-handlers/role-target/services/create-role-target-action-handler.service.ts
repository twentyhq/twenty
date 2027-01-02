import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import {
  WorkspaceMigrationRunnerException,
  WorkspaceMigrationRunnerExceptionCode,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner.exception';

@Injectable()
export class CreateRoleTargetActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'roleTarget',
) {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {
    super();
  }

  protected override async resolveAdditionalProperties(
    {
      targetApplicationUniversalIdentifier,
    }: MetadataUniversalFlatEntity<'roleTarget'>,
    workspaceId: string,
  ) {
    if (!isDefined(targetApplicationUniversalIdentifier)) {
      return { targetApplicationId: null };
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const targetFlatApplication =
      findActiveFlatApplicationByUniversalIdentifier(
        flatApplicationMaps,
        targetApplicationUniversalIdentifier,
      );

    if (!isDefined(targetFlatApplication)) {
      throw new WorkspaceMigrationRunnerException({
        message: `Could not find target application with universal identifier: ${targetApplicationUniversalIdentifier}`,
        code: WorkspaceMigrationRunnerExceptionCode.APPLICATION_NOT_FOUND,
      });
    }

    return { targetApplicationId: targetFlatApplication.id };
  }
}
