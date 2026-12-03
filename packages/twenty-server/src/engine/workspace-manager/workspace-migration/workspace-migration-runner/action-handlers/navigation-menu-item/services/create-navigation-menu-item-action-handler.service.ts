import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateNavigationMenuItemAction,
  UniversalCreateNavigationMenuItemAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/navigation-menu-item/types/workspace-migration-navigation-menu-item-action.type';
import {
  WorkspaceMigrationActionRunnerContext,
  WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateNavigationMenuItemActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'navigationMenuItem',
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
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreateNavigationMenuItemAction>): Promise<
    FlatCreateNavigationMenuItemAction['flatEntities'][number]
  > {
    const {
      targetObjectMetadataId,
      parentId,
      viewId,
      pageLayoutId,
      agentChatChannelId,
      workflowId,
      agentId,
    } = resolveUniversalRelationIdentifiersToIds({
      preallocatedIdByUniversalIdentifierByMetadataName,
      flatEntityMaps: allFlatEntityMaps,
      metadataName: action.metadataName,
      universalForeignKeyValues: universalFlatEntity,
    });

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'navigationMenuItem',
      });

    return {
      ...universalFlatEntity,
      targetObjectMetadataId,
      parentId,
      viewId,
      pageLayoutId,
      agentChatChannelId,
      workflowId,
      agentId,
      applicationId: flatApplication.id,
      id,
      workspaceId,
      ...emptyUniversalForeignKeyAggregators,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateNavigationMenuItemAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateNavigationMenuItemAction>,
  ): Promise<void> {
    return;
  }
}
