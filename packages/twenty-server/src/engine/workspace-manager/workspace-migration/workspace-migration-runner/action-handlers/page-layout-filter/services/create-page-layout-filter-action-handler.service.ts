import { Injectable } from '@nestjs/common';

import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreatePageLayoutFilterAction,
  UniversalCreatePageLayoutFilterAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter/types/workspace-migration-page-layout-filter-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreatePageLayoutFilterActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'pageLayoutFilter',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreatePageLayoutFilterAction>): Promise<FlatCreatePageLayoutFilterAction> {
    return {
      ...action,
      flatEntities: this.transpileUniversalFlatEntitiesOrThrow({
        universalFlatEntities: action.flatEntities,
        transpileUniversalFlatEntity: (universalFlatEntity) => {
          const { pageLayoutId, fieldMetadataId, targetObjectMetadataId } =
            resolveUniversalRelationIdentifiersToIds({
              flatEntityMaps: allFlatEntityMaps,
              metadataName: action.metadataName,
              universalForeignKeyValues: universalFlatEntity,
            });

          return {
            ...universalFlatEntity,
            pageLayoutId,
            fieldMetadataId,
            targetObjectMetadataId,
            applicationId: flatApplication.id,
            id:
              action.createdEntityIdByUniversalIdentifier?.[
                universalFlatEntity.universalIdentifier
              ] ?? v4(),
            workspaceId,
          };
        },
      }),
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreatePageLayoutFilterAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreatePageLayoutFilterAction>,
  ): Promise<void> {
    return;
  }
}
