import { Injectable } from '@nestjs/common';

import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateNavigationMenuItemAction,
  UniversalCreateNavigationMenuItemAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/navigation-menu-item/types/workspace-migration-navigation-menu-item-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateNavigationMenuItemActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'navigationMenuItem',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateNavigationMenuItemAction>): Promise<FlatCreateNavigationMenuItemAction> {
    const createdIdByUniversalIdentifier = Object.fromEntries(
      action.flatEntities.map(({ universalIdentifier }) => [
        universalIdentifier,
        action.createdEntityIdByUniversalIdentifier?.[universalIdentifier] ??
          v4(),
      ]),
    );

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'navigationMenuItem',
      });

    return {
      ...action,
      flatEntities: this.transpileUniversalFlatEntitiesOrThrow({
        universalFlatEntities: action.flatEntities,
        transpileUniversalFlatEntity: (universalFlatEntity) => {
          const {
            targetObjectMetadataId,
            parentId,
            viewId,
            pageLayoutId,
            agentChatChannelId,
            workflowId,
            agentId,
          } = resolveUniversalRelationIdentifiersToIds({
            flatEntityMaps: allFlatEntityMaps,
            metadataName: action.metadataName,
            universalForeignKeyValues: universalFlatEntity,
            preallocatedIdByUniversalIdentifierByMetadataName: {
              navigationMenuItem: createdIdByUniversalIdentifier,
            },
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
            id: createdIdByUniversalIdentifier[
              universalFlatEntity.universalIdentifier
            ],
            workspaceId,
            ...emptyUniversalForeignKeyAggregators,
          };
        },
      }),
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateNavigationMenuItemAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;
    const { flatEntities } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateNavigationMenuItemAction>,
  ): Promise<void> {
    return;
  }
}
