import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import {
  FlatCreateWorkflowAction,
  UniversalCreateWorkflowAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/workflow/types/workspace-migration-workflow-action.type';
import { WorkspaceMigrationCreateEntityRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateWorkflowActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'workflow',
) {
  constructor() {
    super();
  }

  override async transpileUniversalFlatEntityToFlatEntity({
    flatApplication,
    workspaceId,
    universalFlatEntity,
    id,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreateWorkflowAction>): Promise<
    FlatCreateWorkflowAction['flatEntities'][number]
  > {
    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'workflow',
      });

    return {
      ...universalFlatEntity,
      applicationId: flatApplication.id,
      id,
      workspaceId,
      navigationMenuItemIds: [],
      ...emptyUniversalForeignKeyAggregators,
    };
  }
}
