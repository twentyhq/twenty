import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreatePageLayoutAction,
  UniversalCreatePageLayoutAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout/types/workspace-migration-page-layout-action.type';
import {
  WorkspaceMigrationActionRunnerContext,
  WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreatePageLayoutActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'pageLayout',
) {
  constructor() {
    super();
  }

  override async transpileUniversalFlatEntityToFlatEntity({
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
    preallocatedIdByUniversalIdentifierByMetadataName,
    universalFlatEntity,
    id,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreatePageLayoutAction>): Promise<
    FlatCreatePageLayoutAction['flatEntities'][number]
  > {
    const { objectMetadataId, defaultTabToFocusOnMobileAndSidePanelId } =
      resolveUniversalRelationIdentifiersToIds<
        'pageLayout',
        | 'objectMetadataUniversalIdentifier'
        | 'defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier'
      >({
        flatEntityMaps: allFlatEntityMaps,
        metadataName: 'pageLayout',
        universalForeignKeyValues: {
          objectMetadataUniversalIdentifier:
            universalFlatEntity.objectMetadataUniversalIdentifier,
          defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier:
            universalFlatEntity.defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier,
        },
        preallocatedIdByUniversalIdentifierByMetadataName,
      });

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'pageLayout',
      });

    return {
      ...universalFlatEntity,
      objectMetadataId,
      defaultTabToFocusOnMobileAndSidePanelId,
      applicationId: flatApplication.id,
      id,
      workspaceId,
      navigationMenuItemIds: [],
      tabIds: [],
      filterIds: [],
      ...emptyUniversalForeignKeyAggregators,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreatePageLayoutAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreatePageLayoutAction>,
  ): Promise<void> {
    return;
  }
}
