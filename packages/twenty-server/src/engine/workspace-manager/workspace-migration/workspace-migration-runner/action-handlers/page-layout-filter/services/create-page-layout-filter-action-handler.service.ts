import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreatePageLayoutFilterAction,
  UniversalCreatePageLayoutFilterAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter/types/workspace-migration-page-layout-filter-action.type';
import {
  WorkspaceMigrationActionRunnerContext,
  WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreatePageLayoutFilterActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'pageLayoutFilter',
) {
  constructor() {
    super();
  }

  override async transpileUniversalFlatEntityToFlatEntity({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
    universalFlatEntity,
    id,
    preallocatedIdByUniversalIdentifierByMetadataName,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreatePageLayoutFilterAction>): Promise<
    FlatCreatePageLayoutFilterAction['flatEntities'][number]
  > {
    const { pageLayoutId, fieldMetadataId } =
      resolveUniversalRelationIdentifiersToIds({
        preallocatedIdByUniversalIdentifierByMetadataName,
        flatEntityMaps: allFlatEntityMaps,
        metadataName: action.metadataName,
        universalForeignKeyValues: universalFlatEntity,
      });

    return {
      ...universalFlatEntity,
      pageLayoutId,
      fieldMetadataId,
      applicationId: flatApplication.id,
      id,
      workspaceId,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreatePageLayoutFilterAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreatePageLayoutFilterAction>,
  ): Promise<void> {
    return;
  }
}
