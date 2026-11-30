import { Injectable } from '@nestjs/common';

import { FieldMetadataType } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { enrichRecordTableSchemaWithIsPrivate } from 'src/engine/permissions/private-record/utils/enrich-record-table-schema-with-is-private.util';
import { getDeferrableRecordPermissionIndexDefinitions } from 'src/engine/permissions/utils/get-deferrable-record-permission-index-definitions.util';
import { type WorkspaceSchemaIndexDefinition } from 'src/engine/twenty-orm/workspace-schema-manager/types/workspace-schema-index-definition.type';
import { enrichAccessGroupTableSchema } from 'src/engine/permissions/access-group/utils/enrich-access-group-table-schema.util';
import { enrichRecordTableSchemaWithAccessGroupIds } from 'src/engine/permissions/access-group/utils/enrich-record-table-schema-with-access-group-ids.util';
import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import { isCompositeFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-composite-flat-field-metadata.util';
import { isEnumFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-enum-flat-field-metadata.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { resolveSearchVectorAsExpressionForTsVectorField } from 'src/engine/metadata-modules/flat-search-field-metadata/utils/resolve-search-vector-as-expression-for-ts-vector-field.util';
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
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { flatEntityToScalarFlatEntity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/flat-entity-to-scalar-flat-entity.util';
import { applyFieldMetadataOptionRowsToCreatedFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/apply-field-metadata-option-rows-to-created-flat-field-metadata.util';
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
    const { fieldIdByUniversalIdentifier, id: providedObjectId } = action;

    const allFieldIdToBeCreatedInActionByUniversalIdentifierMap = new Map<
      string,
      string
    >();

    for (const universalFlatFieldMetadata of action.universalFlatFieldMetadatas) {
      const providedFieldId =
        fieldIdByUniversalIdentifier?.[
          universalFlatFieldMetadata.universalIdentifier
        ];

      allFieldIdToBeCreatedInActionByUniversalIdentifierMap.set(
        universalFlatFieldMetadata.universalIdentifier,
        providedFieldId ?? v4(),
      );
    }

    const flatObjectMetadata =
      fromUniversalFlatObjectMetadataToFlatObjectMetadata({
        allFieldIdToBeCreatedInActionByUniversalIdentifierMap,
        allFlatEntityMaps,
        context,
        generatedId: providedObjectId ?? v4(),
        universalFlatObjectMetadata: action.flatEntity,
      });

    const flatFieldMetadatas = action.universalFlatFieldMetadatas.map(
      (universalFlatFieldMetadata) =>
        fromUniversalFlatFieldMetadataToFlatFieldMetadata({
          objectMetadataId: flatObjectMetadata.id,
          universalFlatFieldMetadata,
          allFieldIdToBeCreatedInActionByUniversalIdentifierMap,
          allFlatEntityMaps,
          context,
        }),
    );

    return {
      type: action.type,
      metadataName: action.metadataName,
      flatEntity: flatObjectMetadata,
      flatFieldMetadatas,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateObjectAction>,
  ): Promise<void> {
    const { queryRunner, flatAction } = context;
    const { flatEntity: flatObjectMetadata, flatFieldMetadatas } = flatAction;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: [flatObjectMetadata],
    });

    const scalarFieldMetadatas = flatFieldMetadatas.map((flatFieldMetadata) =>
      flatEntityToScalarFlatEntity({
        metadataName: 'fieldMetadata',
        flatEntity: flatFieldMetadata,
      }),
    );

    const fieldMetadataRepository = queryRunner.manager.getRepository(
      ALL_METADATA_ENTITY_BY_METADATA_NAME['fieldMetadata'],
    );

    await fieldMetadataRepository.insert(scalarFieldMetadatas);
  }

  async executeForWorkspaceSchema(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateObjectAction>,
  ): Promise<void> {
    const {
      flatAction,
      queryRunner,
      workspaceId,
      allFlatEntityMaps,
      getSearchFieldMetadatasByTsVectorFieldId,
    } = context;
    const { flatEntity: flatObjectMetadata } = flatAction;
    const flatFieldMetadatas = flatAction.flatFieldMetadatas.map(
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

    const deferredIndexNames = new Set(
      this.getDeferredRecordPermissionIndexDefinitions(context).map(
        (indexDefinition) => indexDefinition.name,
      ),
    );

    for (const index of tableSchema.indexDefinitions) {
      if (deferredIndexNames.has(index.name)) {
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

  protected override getDeferredOperation(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateObjectAction>,
  ) {
    if (
      !isNonEmptyArray(
        this.getDeferredRecordPermissionIndexDefinitions(context),
      )
    ) {
      return undefined;
    }

    return {
      name: 'build_recordPermissionIndexes' as const,
      payload: { objectMetadataId: context.flatAction.flatEntity.id },
    };
  }

  // Each index build waits on a synchronous storage flush, so they leave the request.
  private getDeferredRecordPermissionIndexDefinitions({
    shouldDeferActions,
    flatAction: { flatEntity: flatObjectMetadata },
  }: Pick<
    WorkspaceMigrationActionRunnerContext<FlatCreateObjectAction>,
    'shouldDeferActions' | 'flatAction'
  >): WorkspaceSchemaIndexDefinition[] {
    if (!shouldDeferActions) {
      return [];
    }

    return getDeferrableRecordPermissionIndexDefinitions({
      objectMetadata: flatObjectMetadata,
    });
  }
}
