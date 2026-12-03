import { Injectable } from '@nestjs/common';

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
  type WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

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

  override async transpileUniversalFlatEntityToFlatEntity({
    allFlatEntityMaps,
    workspaceId,
    flatApplication,
    universalFlatEntity,
    id,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreateIndexAction>): Promise<
    FlatCreateIndexAction['flatEntities'][number]
  > {
    return fromUniversalFlatIndexToFlatIndex({
      universalFlatIndexMetadata: universalFlatEntity,
      indexMetadataId: id,
      allFlatEntityMaps,
      workspaceId,
      applicationId: flatApplication.id,
    });
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateIndexAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities,
    });

    const indexFieldMetadataRepository = queryRunner.manager.getRepository(
      IndexFieldMetadataEntity,
    );

    await indexFieldMetadataRepository.insert(
      flatAction.flatEntities.flatMap(
        (flatIndexMetadata) => flatIndexMetadata.flatIndexFieldMetadatas,
      ),
    );
  }

  async executeForWorkspaceSchema(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateIndexAction>,
  ): Promise<void> {
    const {
      allFlatEntityMaps: { flatObjectMetadataMaps, flatFieldMetadataMaps },
      flatAction,
      queryRunner,
      workspaceId,
    } = context;

    for (const flatIndexMetadata of flatAction.flatEntities) {
      if (this.shouldDeferIndexCreation({ ...context, flatIndexMetadata })) {
        continue;
      }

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

  protected override getDeferredOperations(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateIndexAction>,
  ) {
    return context.flatAction.flatEntities
      .filter((flatIndexMetadata) =>
        this.shouldDeferIndexCreation({ ...context, flatIndexMetadata }),
      )
      .map((flatIndexMetadata) => ({
        name: 'build_index' as const,
        payload: { indexMetadataId: flatIndexMetadata.id },
      }));
  }

  private shouldDeferIndexCreation({
    shouldDeferActions,
    allFlatEntityMaps: { flatFieldMetadataMaps },
    flatIndexMetadata,
  }: Pick<
    WorkspaceMigrationActionRunnerArgs<UniversalCreateIndexAction>,
    'shouldDeferActions' | 'allFlatEntityMaps'
  > & {
    flatIndexMetadata: FlatCreateIndexAction['flatEntities'][number];
  }): boolean {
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
