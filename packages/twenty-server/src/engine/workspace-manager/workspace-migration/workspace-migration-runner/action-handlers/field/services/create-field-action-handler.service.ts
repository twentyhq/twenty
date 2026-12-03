import { Injectable } from '@nestjs/common';

import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined, isMorphRelationHead } from 'twenty-shared/utils';
import { type QueryRunner } from 'typeorm';

import { buildManyToOneForeignKeyDefinition } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/build-many-to-one-foreign-key-definition.util';
import { getDeferredForeignKeyValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/get-deferred-foreign-key-validation.util';
import { getDeferredStoredFormulaFieldsComputation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/get-deferred-stored-formula-fields-computation.util';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import { flatEntityToScalarFlatEntity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/flat-entity-to-scalar-flat-entity.util';
import { insertInChunks } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/insert-in-chunks.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type MetadataFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';
import { resolveSearchVectorAsExpressionForTsVectorField } from 'src/engine/metadata-modules/flat-search-field-metadata/utils/resolve-search-vector-as-expression-for-ts-vector-field.util';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import {
  type FlatCreateFieldAction,
  type UniversalCreateFieldAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { fromUniversalFlatFieldMetadataToFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/from-universal-flat-field-metadata-to-flat-field-metadata.util';
import {
  WorkspaceMigrationActionRunnerContext,
  type WorkspaceMigrationCreateEntityRunnerArgs,
  type WorkspaceMigrationFlatActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { applyFieldMetadataOptionRowsToCreatedFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/apply-field-metadata-option-rows-to-created-flat-field-metadata.util';
import { generateColumnDefinitions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/generate-column-definitions.util';
import { getWorkspaceSchemaContextForMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-workspace-schema-context-for-migration.util';
import {
  collectEnumOperationsForField,
  EnumOperation,
  executeBatchEnumOperations,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/workspace-schema-enum-operations.util';

@Injectable()
export class CreateFieldActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'fieldMetadata',
) {
  private readonly fieldIdByUniversalIdentifierMapByAction = new WeakMap<
    UniversalCreateFieldAction,
    Map<string, string>
  >();

  constructor(
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
  ) {
    super();
  }

  override async transpileUniversalFlatEntityToFlatEntity(
    context: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreateFieldAction>,
  ): Promise<FlatFieldMetadata> {
    const { action, allFlatEntityMaps, universalFlatEntity, id } = context;

    const allFieldIdToBeCreatedInActionByUniversalIdentifierMap =
      this.getFieldIdToBeCreatedByUniversalIdentifierMap(action);

    allFieldIdToBeCreatedInActionByUniversalIdentifierMap.set(
      universalFlatEntity.universalIdentifier,
      id,
    );

    return fromUniversalFlatFieldMetadataToFlatFieldMetadata({
      universalFlatFieldMetadata: universalFlatEntity,
      allFieldIdToBeCreatedInActionByUniversalIdentifierMap,
      allFlatEntityMaps,
      context,
    });
  }

  private getFieldIdToBeCreatedByUniversalIdentifierMap(
    action: UniversalCreateFieldAction,
  ): Map<string, string> {
    const cachedFieldIdByUniversalIdentifierMap =
      this.fieldIdByUniversalIdentifierMapByAction.get(action);

    if (isDefined(cachedFieldIdByUniversalIdentifierMap)) {
      return cachedFieldIdByUniversalIdentifierMap;
    }

    const fieldIdByUniversalIdentifierMap = new Map<string, string>([
      ...Object.entries(action.idByUniversalIdentifier ?? {}),
      ...Object.entries(action.fieldIdByUniversalIdentifier ?? {}),
    ]);

    this.fieldIdByUniversalIdentifierMapByAction.set(
      action,
      fieldIdByUniversalIdentifierMap,
    );

    return fieldIdByUniversalIdentifierMap;
  }

  override async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateFieldAction>,
  ): Promise<void> {
    const { flatActions, queryRunner } = context;

    await insertInChunks({
      repository: queryRunner.manager.getRepository(
        ALL_METADATA_ENTITY_BY_METADATA_NAME['fieldMetadata'],
      ),
      rows: flatActions
        .flatMap(({ flatEntities }) => flatEntities)
        .map((flatEntity) =>
          flatEntityToScalarFlatEntity({
            flatEntity,
            metadataName: 'fieldMetadata',
          }),
        ),
      shouldStayWithPreviousRow: ({ row, previousRow }) =>
        previousRow.relationTargetFieldMetadataId === row.id,
    });
  }

  override async executeForWorkspaceSchema(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateFieldAction>,
  ): Promise<void> {
    const {
      flatActions,
      queryRunner,
      allFlatEntityMaps: {
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatSearchFieldMetadataMaps,
      },
      getSearchFieldMetadatasByTsVectorFieldId,
      workspaceId,
      shouldDeferActions,
    } = context;

    const createdFlatFieldMetadatas = flatActions.flatMap(
      ({ flatEntities }) => flatEntities,
    );

    const deferredForeignKeyValidationFieldMetadataIds = new Set(
      createdFlatFieldMetadatas
        .map(
          (flatFieldMetadata) =>
            getDeferredForeignKeyValidation({
              flatFieldMetadata,
              shouldDeferActions,
            })?.payload.fieldMetadataId,
        )
        .filter(isDefined),
    );

    const fieldsByObjectMetadataId = new Map<string, FlatFieldMetadata[]>();

    for (const flatFieldMetadata of createdFlatFieldMetadatas) {
      const existingFields = fieldsByObjectMetadataId.get(
        flatFieldMetadata.objectMetadataId,
      );

      if (isDefined(existingFields)) {
        existingFields.push(flatFieldMetadata);
      } else {
        fieldsByObjectMetadataId.set(flatFieldMetadata.objectMetadataId, [
          flatFieldMetadata,
        ]);
      }
    }

    for (const [
      objectMetadataId,
      createdFlatFieldMetadatas,
    ] of fieldsByObjectMetadataId) {
      const flatObjectMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityMaps: flatObjectMetadataMaps,
        flatEntityId: objectMetadataId,
      });

      const { schemaName, tableName } = getWorkspaceSchemaContextForMigration({
        workspaceId,
        objectMetadata: flatObjectMetadata,
      });

      const objectFlatFieldMetadatas = [
        ...new Map(
          [
            ...findManyFlatEntityByIdInFlatEntityMaps({
              flatEntityMaps: flatFieldMetadataMaps,
              flatEntityIds: flatObjectMetadata.fieldIds,
            }),
            ...createdFlatFieldMetadatas,
          ].map((flatFieldMetadata) => [
            flatFieldMetadata.id,
            flatFieldMetadata,
          ]),
        ).values(),
      ];

      for (const createdFlatFieldMetadata of createdFlatFieldMetadatas) {
        const flatFieldMetadata =
          applyFieldMetadataOptionRowsToCreatedFlatFieldMetadata({
            flatFieldMetadata: createdFlatFieldMetadata,
            fieldMetadataOptionEnumChanges:
              context.fieldMetadataOptionEnumChanges,
          });

        await this.executeSingleFieldMetadataWorkspaceSchema({
          flatFieldMetadata,
          isForeignKeyValidationDeferred:
            deferredForeignKeyValidationFieldMetadataIds.has(
              flatFieldMetadata.id,
            ),
          flatObjectMetadata,
          flatObjectMetadataMaps,
          objectFlatFieldMetadatas,
          flatSearchFieldMetadataMaps,
          getSearchFieldMetadatasByTsVectorFieldId,
          queryRunner,
          schemaName,
          tableName,
          workspaceId,
        });
      }
    }
  }

  override getDeferredOperations({
    flatAction,
    shouldDeferActions,
  }: Pick<
    WorkspaceMigrationFlatActionRunnerContext<FlatCreateFieldAction>,
    'flatAction' | 'shouldDeferActions'
  >) {
    return flatAction.flatEntities.flatMap((flatFieldMetadata) =>
      [
        getDeferredForeignKeyValidation({
          flatFieldMetadata,
          shouldDeferActions,
        }),
        getDeferredStoredFormulaFieldsComputation({ flatFieldMetadata }),
      ].filter(isDefined),
    );
  }

  private async executeSingleFieldMetadataWorkspaceSchema({
    flatFieldMetadata,
    isForeignKeyValidationDeferred,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    objectFlatFieldMetadatas,
    flatSearchFieldMetadataMaps,
    getSearchFieldMetadatasByTsVectorFieldId,
    queryRunner,
    schemaName,
    tableName,
    workspaceId,
  }: {
    flatFieldMetadata: FlatFieldMetadata;
    isForeignKeyValidationDeferred: boolean;
    flatObjectMetadata: FlatObjectMetadata;
    flatObjectMetadataMaps: MetadataFlatEntityMaps<'objectMetadata'>;
    objectFlatFieldMetadatas: FlatFieldMetadata[];
    flatSearchFieldMetadataMaps: FlatEntityMaps<FlatSearchFieldMetadata>;
    getSearchFieldMetadatasByTsVectorFieldId?: (
      tsVectorFieldMetadataId: string,
    ) => FlatSearchFieldMetadata[];
    queryRunner: QueryRunner;
    schemaName: string;
    tableName: string;
    workspaceId: string;
  }): Promise<void> {
    if (isMorphRelationHead(flatFieldMetadata)) {
      return;
    }

    const enumOperations = collectEnumOperationsForField({
      flatFieldMetadata,
      tableName,
      operation: EnumOperation.CREATE,
    });

    const columnDefinitions = generateColumnDefinitions({
      flatFieldMetadata,
      flatObjectMetadata,
      workspaceId,
      searchVectorAsExpression: isFlatFieldMetadataOfType(
        flatFieldMetadata,
        FieldMetadataType.TS_VECTOR,
      )
        ? resolveSearchVectorAsExpressionForTsVectorField({
            tsVectorFieldMetadataId: flatFieldMetadata.id,
            objectFlatFieldMetadatas,
            flatSearchFieldMetadataMaps,
            getSearchFieldMetadatasByTsVectorFieldId,
          })
        : undefined,
    });

    await executeBatchEnumOperations({
      enumOperations,
      queryRunner,
      schemaName,
      workspaceSchemaManagerService: this.workspaceSchemaManagerService,
    });

    await this.workspaceSchemaManagerService.columnManager.addColumns({
      queryRunner,
      schemaName,
      tableName,
      columnDefinitions,
    });

    if (
      isMorphOrRelationFlatFieldMetadata(flatFieldMetadata) &&
      flatFieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE
    ) {
      await this.workspaceSchemaManagerService.foreignKeyManager.createForeignKey(
        {
          queryRunner,
          schemaName,
          foreignKey: buildManyToOneForeignKeyDefinition({
            flatFieldMetadata,
            flatObjectMetadataMaps,
            tableName,
          }),
          isNotValid: isForeignKeyValidationDeferred,
        },
      );
    }
  }
}
