import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import {
  FlatCreateMessagingProviderAction,
  UniversalCreateMessagingProviderAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/messaging-provider/types/workspace-migration-messaging-provider-action.type';
import {
  WorkspaceMigrationActionRunnerContext,
  WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateMessagingProviderActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'messagingProvider',
) {
  constructor() {
    super();
  }

  override async transpileUniversalFlatEntityToFlatEntity({
    flatApplication,
    workspaceId,
    universalFlatEntity,
    id,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreateMessagingProviderAction>): Promise<
    FlatCreateMessagingProviderAction['flatEntities'][number]
  > {
    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'messagingProvider',
      });

    return {
      ...universalFlatEntity,
      applicationId: flatApplication.id,
      id,
      workspaceId,
      ...emptyUniversalForeignKeyAggregators,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateMessagingProviderAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateMessagingProviderAction>,
  ): Promise<void> {
    return;
  }
}
