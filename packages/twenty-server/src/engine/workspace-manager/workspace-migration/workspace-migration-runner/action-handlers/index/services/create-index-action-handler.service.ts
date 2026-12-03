import { Injectable } from '@nestjs/common';

import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { IndexFieldMetadataEntity } from 'src/engine/metadata-modules/index-metadata/index-field-metadata.entity';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import {
  type FlatCreateIndexAction,
  type UniversalCreateIndexAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/index/types/workspace-migration-index-action.type';
import { fromUniversalFlatIndexToFlatIndex } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/from-universal-flat-index-to-flat-index.util';
import { createIndexInWorkspaceSchema } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/index-action-handler.utils';
import { isIndexCreationDeferrable } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/is-index-creation-deferrable.util';
import {
  type WorkspaceMigrationActionRunnerArgs,
  type WorkspaceMigrationActionRunnerContext,
  type WorkspaceMigrationCreateActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { insertInChunks } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/insert-in-chunks.util';

@Injectable()
export class CreateIndexActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'index',
) {
  constructor(
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
  ) {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalCreateIndexAction>,
  ): Promise<FlatCreateIndexAction> {
    const { action, allFlatEntityMaps, workspaceId, flatApplication } = context;

    const flatEntity = fromUniversalFlatIndexToFlatIndex({
      universalFlatIndexMetadata: action.flatEntity,
      indexMetadataId: action.id ?? v4(),
      allFlatEntityMaps,
      workspaceId,
      applicationId: flatApplication.id,
    });

    return {
      type: action.type,
      metadataName: action.metadataName,
      flatEntity,
    };
  }

  override async executeCreateForMetadata(
    context: WorkspaceMigrationCreateActionRunnerContext<FlatCreateIndexAction>,
  ): Promise<void> {
    const { flatActions, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatActions.map(({ flatEntity }) => flatEntity),
    });

    await insertInChunks({
      repository: queryRunner.manager.getRepository(IndexFieldMetadataEntity),
      rows: flatActions.flatMap(
        ({ flatEntity }) => flatEntity.flatIndexFieldMetadatas,
      ),
    });
  }

  override async executeCreateForWorkspaceSchema(
    context: WorkspaceMigrationCreateActionRunnerContext<FlatCreateIndexAction>,
  ): Promise<void> {
    const {
      allFlatEntityMaps: { flatObjectMetadataMaps, flatFieldMetadataMaps },
      flatActions,
      queryRunner,
      workspaceId,
    } = context;

    for (const flatAction of flatActions) {
      if (this.shouldDeferIndexCreation({ ...context, flatAction })) {
        continue;
      }

      const flatIndexMetadata = flatAction.flatEntity;

      const flatObjectMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityMaps: flatObjectMetadataMaps,
        flatEntityId: flatIndexMetadata.objectMetadataId,
      });

      await createIndexInWorkspaceSchema({
        flatIndexMetadata,
        flatFieldMetadataMaps,
        flatObjectMetadata,
        workspaceSchemaManagerService: this.workspaceSchemaManagerService,
        queryRunner,
        workspaceId,
      });
    }
  }

  protected override getDeferredOperation(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateIndexAction>,
  ) {
    if (!this.shouldDeferIndexCreation(context)) {
      return undefined;
    }

    return {
      name: 'build_index' as const,
      payload: { indexMetadataId: context.flatAction.flatEntity.id },
    };
  }

  private shouldDeferIndexCreation({
    shouldDeferActions,
    allFlatEntityMaps: { flatFieldMetadataMaps },
    flatAction: { flatEntity: flatIndexMetadata },
  }: WorkspaceMigrationActionRunnerContext<FlatCreateIndexAction>): boolean {
    if (!shouldDeferActions) {
      return false;
    }

    return isIndexCreationDeferrable({
      flatIndexMetadata,
      indexedFlatFieldMetadatas: findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: flatFieldMetadataMaps,
        flatEntityIds: flatIndexMetadata.flatIndexFieldMetadatas.map(
          (flatIndexFieldMetadata) => flatIndexFieldMetadata.fieldMetadataId,
        ),
      }),
    });
  }
}
