import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateRoleApplicationAction,
  UniversalCreateRoleApplicationAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-application/types/workspace-migration-role-application-action.type';
import {
  WorkspaceMigrationRunnerException,
  WorkspaceMigrationRunnerExceptionCode,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner.exception';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateRoleApplicationActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'roleApplication',
) {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {
    super();
  }

  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateRoleApplicationAction>): Promise<FlatCreateRoleApplicationAction> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    return {
      ...action,
      flatEntities: this.transpileUniversalFlatEntitiesOrThrow({
        universalFlatEntities: action.flatEntities,
        transpileUniversalFlatEntity: (universalFlatEntity) => {
          const relationIds = resolveUniversalRelationIdentifiersToIds({
            flatEntityMaps: allFlatEntityMaps,
            metadataName: action.metadataName,
            universalForeignKeyValues: universalFlatEntity,
          });

          const authorizedFlatApplication =
            findActiveFlatApplicationByUniversalIdentifier(
              flatApplicationMaps,
              universalFlatEntity.authorizedApplicationUniversalIdentifier,
            );

          if (!isDefined(authorizedFlatApplication)) {
            throw new WorkspaceMigrationRunnerException({
              message: `Could not find authorized application with universal identifier: ${universalFlatEntity.authorizedApplicationUniversalIdentifier}`,
              code: WorkspaceMigrationRunnerExceptionCode.APPLICATION_NOT_FOUND,
            });
          }

          return {
            ...universalFlatEntity,
            ...relationIds,
            authorizedApplicationId: authorizedFlatApplication.id,
            applicationId: flatApplication.id,
            id:
              action.createdEntityIdByUniversalIdentifier?.[
                universalFlatEntity.universalIdentifier
              ] ?? v7(),
            workspaceId,
          };
        },
      }),
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateRoleApplicationAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateRoleApplicationAction>,
  ): Promise<void> {
    return;
  }
}
