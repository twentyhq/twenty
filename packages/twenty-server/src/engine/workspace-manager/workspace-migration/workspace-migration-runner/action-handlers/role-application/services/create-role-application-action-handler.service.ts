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
export class CreateRoleApplicationActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'roleApplication',
) {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {
    super();
  }

  protected override async resolveAdditionalProperties(
    {
      authorizedApplicationUniversalIdentifier,
    }: MetadataUniversalFlatEntity<'roleApplication'>,
    workspaceId: string,
  ) {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const authorizedFlatApplication =
      findActiveFlatApplicationByUniversalIdentifier(
        flatApplicationMaps,
        authorizedApplicationUniversalIdentifier,
      );

    if (!isDefined(authorizedFlatApplication)) {
      throw new WorkspaceMigrationRunnerException({
        message: `Could not find authorized application with universal identifier: ${authorizedApplicationUniversalIdentifier}`,
        code: WorkspaceMigrationRunnerExceptionCode.APPLICATION_NOT_FOUND,
      });
    }

    return { authorizedApplicationId: authorizedFlatApplication.id };
  }
}
