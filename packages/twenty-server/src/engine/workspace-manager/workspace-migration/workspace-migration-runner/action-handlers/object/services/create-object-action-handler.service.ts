import { Injectable } from '@nestjs/common';

import { FieldMetadataType } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { enrichRecordTableSchemaWithIsPrivate } from 'src/engine/permissions/private-record/utils/enrich-record-table-schema-with-is-private.util';
import { getDeferrableRecordPermissionIndexDefinitions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-deferrable-record-permission-index-definitions.util';
import { enrichAccessGroupTableSchema } from 'src/engine/permissions/access-group/utils/enrich-access-group-table-schema.util';
import { enrichRecordTableSchemaWithAccessGroupIds } from 'src/engine/permissions/access-group/utils/enrich-record-table-schema-with-access-group-ids.util';
import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import { isCompositeFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-composite-flat-field-metadata.util';
import { isEnumFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-enum-flat-field-metadata.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { resolveSearchVectorAsExpressionForTsVectorField } from 'src/engine/metadata-modules/flat-search-field-metadata/utils/resolve-search-vector-as-expression-for-ts-vector-field.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import {
  FlatCreateObjectAction,
  UniversalCreateObjectAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object/types/workspace-migration-object-action.type';
import { fromUniversalFlatFieldMetadataToFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/from-universal-flat-field-metadata-to-flat-field-metadata.util';
import { fromUniversalFlatObjectMetadataToFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/object/services/utils/from-universal-flat-object-metadata-to-flat-object-metadata.util';
import {
  type WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
  type WorkspaceMigrationFlatActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { flatEntityToScalarFlatEntity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/flat-entity-to-scalar-flat-entity.util';
import { applyFieldMetadataOptionRowsToCreatedFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/apply-field-metadata-option-rows-to-created-flat-field-metadata.util';
import { insertInChunks } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/insert-in-chunks.util';
import { generateColumnDefinitions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/generate-column-definitions.util';
import { getWorkspaceSchemaContextForMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-workspace-schema-context-for-migration.util';
import {
  collectEnumOperationsForObject,
  EnumOperation,
  executeBatchEnumOperations,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/workspace-schema-enum-operations.util';

@Injectable()
export class CreateObjectActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'objectMetadata',
) {
  constructor(
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
  ) {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalCreateObjectAction>,
  ): Promise<FlatCreateObjectAction> {
    const { action, allFlatEntityMaps } = context;

    const allFieldIdToBeCreatedInActionByUniversalIdentifierMap = new Map<
      string,
      string
    >(
      action.universalFlatFieldMetadatas.map(({ universalIdentifier }) => [
        universalIdentifier,
        action.fieldIdByUniversalIdentifier?.[universalIdentifier] ?? v4(),
      ]),
    );

    const flatEntities: FlatCreateObjectAction['flatEntities'] = [];
    const flatFieldMetadatas: FlatCreateObjectAction['flatFieldMetadatas'] = [];

    for (const universalFlatObjectMetadata of action.flatEntities) {
      const flatObjectMetadata =
        fromUniversalFlatObjectMetadataToFlatObjectMetadata({
          allFieldIdToBeCreatedInActionByUniversalIdentifierMap,
          allFlatEntityMaps,
          context,
          generatedId:
            action.idByUniversalIdentifier?.[
              universalFlatObjectMetadata.universalIdentifier
            ] ?? v4(),
          universalFlatObjectMetadata,
        });

      flatEntities.push(flatObjectMetadata);
      flatFieldMetadatas.push(
        ...action.universalFlatFieldMetadatas
          .filter(
            (universalFlatFieldMetadata) =>
              universalFlatFieldMetadata.objectMetadataUniversalIdentifier ===
              universalFlatObjectMetadata.universalIdentifier,
          )
          .map((universalFlatFieldMetadata) =>
            fromUniversalFlatFieldMetadataToFlatFieldMetadata({
              objectMetadataId: flatObjectMetadata.id,
              universalFlatFieldMetadata,
              allFieldIdToBeCreatedInActionByUniversalIdentifierMap,
              allFlatEntityMaps,
              context,
            }),
          ),
      );
    }

    return {
      type: action.type,
      metadataName: action.metadataName,
      flatEntities,
      flatFieldMetadatas,
    };
  }

  override async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateObjectAction>,
  ): Promise<void> {
    const { queryRunner, flatActions } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatActions.flatMap(({ flatEntities }) => flatEntities),
    });

    await insertInChunks({
      repository: queryRunner.manager.getRepository(
        ALL_METADATA_ENTITY_BY_METADATA_NAME['fieldMetadata'],
      ),
      rows: flatActions.flatMap(({ flatFieldMetadatas }) =>
        flatFieldMetadatas.map((flatFieldMetadata) =>
          flatEntityToScalarFlatEntity({
            metadataName: 'fieldMetadata',
            flatEntity: flatFieldMetadata,
          }),
        ),
      ),
    });
  }

  override async executeForWorkspaceSchema(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateObjectAction>,
  ): Promise<void> {
    for (const flatAction of context.flatActions) {
      for (const flatObjectMetadata of flatAction.flatEntities) {
        await this.executeSingleObjectWorkspaceSchema({
          ...context,
          flatObjectMetadata,
          flatFieldMetadatas: flatAction.flatFieldMetadatas.filter(
            (flatFieldMetadata) =>
              flatFieldMetadata.objectMetadataId === flatObjectMetadata.id,
          ),
        });
      }
    }
  }

  private async executeSingleObjectWorkspaceSchema(
    context: Omit<
      WorkspaceMigrationActionRunnerContext<FlatCreateObjectAction>,
      'flatActions'
    > & {
      flatObjectMetadata: FlatObjectMetadata;
      flatFieldMetadatas: FlatFieldMetadata[];
    },
  ): Promise<void> {
    const {
      flatObjectMetadata,
      queryRunner,
      workspaceId,
      allFlatEntityMaps,
      getSearchFieldMetadatasByTsVectorFieldId,
    } = context;
    const flatFieldMetadatas = context.flatFieldMetadatas.map(
      (flatFieldMetadata) =>
        applyFieldMetadataOptionRowsToCreatedFlatFieldMetadata({
          flatFieldMetadata,
          fieldMetadataOptionEnumChanges:
            context.fieldMetadataOptionEnumChanges,
        }),
    );

    const { schemaName, tableName } = getWorkspaceSchemaContextForMigration({
      workspaceId,
      objectMetadata: flatObjectMetadata,
    });

    const columnDefinitions = flatFieldMetadatas.flatMap((flatFieldMetadata) =>
      generateColumnDefinitions({
        flatFieldMetadata,
        flatObjectMetadata,
        workspaceId,
        searchVectorAsExpression: isFlatFieldMetadataOfType(
          flatFieldMetadata,
          FieldMetadataType.TS_VECTOR,
        )
          ? resolveSearchVectorAsExpressionForTsVectorField({
              tsVectorFieldMetadataId: flatFieldMetadata.id,
              objectFlatFieldMetadatas: flatFieldMetadatas,
              flatSearchFieldMetadataMaps:
                allFlatEntityMaps.flatSearchFieldMetadataMaps,
              getSearchFieldMetadatasByTsVectorFieldId,
            })
          : undefined,
      }),
    );

    const enumOrCompositeFlatFieldMetadatas = flatFieldMetadatas.filter(
      (flatFieldMetadata) =>
        isEnumFlatFieldMetadata(flatFieldMetadata) ||
        isCompositeFlatFieldMetadata(flatFieldMetadata),
    );

    const enumOperations = collectEnumOperationsForObject({
      flatFieldMetadatas: enumOrCompositeFlatFieldMetadatas,
      tableName,
      operation: EnumOperation.CREATE,
    });

    await executeBatchEnumOperations({
      enumOperations,
      queryRunner,
      schemaName,
      workspaceSchemaManagerService: this.workspaceSchemaManagerService,
    });

    const tableSchema = enrichRecordTableSchemaWithIsPrivate({
      objectMetadata: flatObjectMetadata,
      tableSchema: enrichRecordTableSchemaWithAccessGroupIds({
        objectMetadata: flatObjectMetadata,
        tableSchema: enrichAccessGroupTableSchema({
          objectMetadata: flatObjectMetadata,
          tableSchema: { columnDefinitions, indexDefinitions: [] },
        }),
      }),
    });

    await this.workspaceSchemaManagerService.tableManager.createTable({
      queryRunner,
      schemaName,
      tableName,
      columnDefinitions: tableSchema.columnDefinitions,
    });

    for (const index of tableSchema.indexDefinitions) {
      if (!index.isUnique) {
        continue;
      }

      await this.workspaceSchemaManagerService.indexManager.createIndex({
        queryRunner,
        schemaName,
        tableName,
        index,
      });
    }
  }

  protected override getDeferredOperations({
    flatAction,
  }: WorkspaceMigrationFlatActionRunnerContext<FlatCreateObjectAction>) {
    return flatAction.flatEntities
      .filter((flatObjectMetadata) =>
        isNonEmptyArray(
          getDeferrableRecordPermissionIndexDefinitions({
            objectMetadata: flatObjectMetadata,
          }),
        ),
      )
      .map((flatObjectMetadata) => ({
        name: 'build_recordPermissionIndexes' as const,
        payload: { objectMetadataId: flatObjectMetadata.id },
      }));
  }
}
