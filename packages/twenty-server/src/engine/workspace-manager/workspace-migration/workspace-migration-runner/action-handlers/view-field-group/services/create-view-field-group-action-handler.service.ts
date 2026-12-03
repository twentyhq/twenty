import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { ViewFieldGroupEntity } from 'src/engine/metadata-modules/view-field-group/entities/view-field-group.entity';
import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreateViewFieldGroupAction,
  UniversalCreateViewFieldGroupAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field-group/types/workspace-migration-view-field-group-action.type';
import {
  WorkspaceMigrationActionRunnerContext,
  WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { insertInChunks } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/insert-in-chunks.util';

@Injectable()
export class CreateViewFieldGroupActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'viewFieldGroup',
) {
  override async transpileUniversalFlatEntityToFlatEntity({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
    universalFlatEntity,
    id,
    preallocatedIdByUniversalIdentifierByMetadataName,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreateViewFieldGroupAction>): Promise<
    FlatCreateViewFieldGroupAction['flatEntities'][number]
  > {
    const { viewId } = resolveUniversalRelationIdentifiersToIds({
      preallocatedIdByUniversalIdentifierByMetadataName,
      flatEntityMaps: allFlatEntityMaps,
      metadataName: action.metadataName,
      universalForeignKeyValues: universalFlatEntity,
    });

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'viewFieldGroup',
      });

    return {
      ...universalFlatEntity,
      viewId,
      id,
      applicationId: flatApplication.id,
      workspaceId,
      viewFieldIds: [],
      ...emptyUniversalForeignKeyAggregators,
    };
  }

  override async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateViewFieldGroupAction>,
  ): Promise<void> {
    const { flatActions, queryRunner, workspaceId } = context;

    await insertInChunks({
      repository:
        queryRunner.manager.getRepository<ViewFieldGroupEntity>(
          ViewFieldGroupEntity,
        ),
      rows: flatActions
        .flatMap(({ flatEntities }) => flatEntities)
        .map((flatEntity) => ({
          ...flatEntity,
          workspaceId,
        })),
    });
  }
}
