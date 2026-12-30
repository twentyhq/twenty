import { Injectable } from '@nestjs/common';

import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  getFieldMetadataFormulaEvaluation,
  isDefined,
  isMorphRelationHead,
} from 'twenty-shared/utils';
import { ColumnType, type QueryRunner } from 'typeorm';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { createIndexInWorkspaceSchema } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/index-action-handler.utils';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { computeCompositeColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-column-name.util';
import { getCompositePropertiesWithColumns } from 'src/engine/metadata-modules/field-metadata/utils/get-composite-properties-with-columns.util';
import { getCompositeTypeOrThrow } from 'src/engine/metadata-modules/field-metadata/utils/get-composite-type-or-throw.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { findFieldRelatedIndexes } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-field-related-index.util';
import { FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isCompositeFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-composite-flat-field-metadata.util';
import { isEnumFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-enum-flat-field-metadata.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { normalizeIconDefaultValueOrThrow } from 'src/engine/metadata-modules/flat-field-metadata/utils/normalize-icon-default-value-or-throw.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { resolveSearchVectorAsExpressionForTsVectorField } from 'src/engine/metadata-modules/flat-search-field-metadata/utils/resolve-search-vector-as-expression-for-ts-vector-field.util';
import { isFieldMetadataOptionEntityAvailable } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/is-field-metadata-option-entity-available.util';
import { FieldMetadataOptionEnumSchemaService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/field-metadata-option-enum-schema.service';
import { fromFieldMetadataOptionsToOptionRows } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/from-field-metadata-options-to-option-rows.util';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { isMorphOrRelationFieldMetadataType } from 'src/engine/utils/is-morph-or-relation-field-metadata-type.util';
import { UniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-update.type';
import { resolveUniversalUpdateRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-update-relation-identifiers-to-ids.util';
import {
  FlatUpdateFieldAction,
  UniversalUpdateFieldAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { serializeDefaultValue } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/utils/serialize-default-value.util';
import { isFieldMetadataFormulaUnchanged } from 'src/engine/metadata-modules/formula-field/utils/is-field-metadata-formula-unchanged.util';
import { type DeferredWorkspaceOperation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';
import { computeForeignKeyRebuild } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/compute-foreign-key-rebuild.util';
import { getDeferredStoredFormulaFieldsComputation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/get-deferred-stored-formula-fields-computation.util';
import { fromUniversalSettingsToFlatFieldMetadataSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/from-universal-settings-to-flat-field-metadata-settings.util';
import {
  WorkspaceMigrationActionExecutionException,
  WorkspaceMigrationActionExecutionExceptionCode,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-action-execution.exception';
import {
  type WorkspaceMigrationActionRunnerArgs,
  type WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';
import { fieldMetadataTypeToColumnType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/field-metadata-type-to-column-type.util';
import {
  generateColumnDefinitions,
  generateCompositeColumnDefinition,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/generate-column-definitions.util';
import { getWorkspaceSchemaContextForMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-workspace-schema-context-for-migration.util';
import {
  collectEnumOperationsForField,
  EnumOperation,
  executeBatchEnumOperations,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/workspace-schema-enum-operations.util';

type UpdateFieldPropertyHandlerArgs<
  T extends FieldMetadataType = FieldMetadataType,
> = {
  queryRunner: QueryRunner;
  schemaName: string;
  tableName: string;
  flatFieldMetadata: FlatFieldMetadata<T>;
  update: UniversalFlatEntityUpdate<'fieldMetadata'>;
};

type NameUpdateHandlerArgs<T extends FieldMetadataType = FieldMetadataType> =
  UpdateFieldPropertyHandlerArgs<T> & {
    toName: string;
  };

type DefaultValueUpdateHandlerArgs<
  T extends FieldMetadataType = FieldMetadataType,
> = UpdateFieldPropertyHandlerArgs<T> & {
  toDefaultValue: FlatFieldMetadata['defaultValue'];
};

type NullableUpdateHandlerArgs = Omit<
  UpdateFieldPropertyHandlerArgs,
  'update'
> & {
  toIsNullable: boolean;
};

@Injectable()
export class UpdateFieldActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'fieldMetadata',
) {
  constructor(
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
    private readonly fieldMetadataOptionEnumSchemaService: FieldMetadataOptionEnumSchemaService,
  ) {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalUpdateFieldAction>,
  ): Promise<FlatUpdateFieldAction> {
    const { action, allFlatEntityMaps } = context;

    const flatFieldMetadata = findFlatEntityByUniversalIdentifierOrThrow({
      flatEntityMaps: allFlatEntityMaps.flatFieldMetadataMaps,
      universalIdentifier: action.universalIdentifier,
    });

    const { universalSettings, ...updateWithResolvedForeignKeys } =
      resolveUniversalUpdateRelationIdentifiersToIds({
        metadataName: 'fieldMetadata',
        universalUpdate: action.update,
        allFlatEntityMaps,
      });

    const update =
      universalSettings === undefined
        ? updateWithResolvedForeignKeys
        : {
            ...updateWithResolvedForeignKeys,
            settings: fromUniversalSettingsToFlatFieldMetadataSettings({
              universalSettings,
              allFieldIdToBeCreatedInActionByUniversalIdentifierMap: new Map(),
              flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
            }),
          };

    return {
      type: 'update',
      metadataName: 'fieldMetadata',
      entityId: flatFieldMetadata.id,
      update,
      rebuildSearchVector: action.rebuildSearchVector,
    };
  }

  override getDeferredOperations({
    flatAction: { entityId, update },
    allFlatEntityMaps: { flatFieldMetadataMaps },
    shouldDeferActions,
  }: WorkspaceMigrationActionRunnerContext<FlatUpdateFieldAction>): DeferredWorkspaceOperation[] {
    // The maps still hold the field as it was before this update
    const existingFlatFieldMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow(
      {
        flatEntityId: entityId,
        flatEntityMaps: flatFieldMetadataMaps,
      },
    );

    const foreignKeyRebuild = computeForeignKeyRebuild({
      flatFieldMetadata: existingFlatFieldMetadata,
      updatedSettings: update.settings,
    });

    const deferredOperations: DeferredWorkspaceOperation[] = [];

    if (
      shouldDeferActions &&
      isDefined(foreignKeyRebuild) &&
      !foreignKeyRebuild.isRelationTypeSwitch
    ) {
      deferredOperations.push({
        name: 'validate_foreignKey',
        payload: { fieldMetadataId: entityId },
      });
    }

    if (
      !isDefined(update.formula) ||
      (isFieldMetadataFormulaUnchanged({
        formula: update.formula,
        existingFormula: existingFlatFieldMetadata.formula,
      }) &&
        getFieldMetadataFormulaEvaluation({ formula: update.formula }) ===
          getFieldMetadataFormulaEvaluation(existingFlatFieldMetadata))
    ) {
      return deferredOperations;
    }

    const deferredOperation = getDeferredStoredFormulaFieldsComputation({
      flatFieldMetadata: {
        ...existingFlatFieldMetadata,
        formula: update.formula,
      },
    });

    if (isDefined(deferredOperation)) {
      deferredOperations.push(deferredOperation);
    }

    return deferredOperations;
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatUpdateFieldAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;
    const fieldMetadataRepository =
      queryRunner.manager.getRepository<FieldMetadataEntity>(
        FieldMetadataEntity,
      );

    const { entityId, update } = flatAction;

    // isUnique is derived from IndexMetadata at cache build time and has
    // no underlying column on fieldMetadata. It travels in the update
    // payload only so per-type validators (e.g. FILES rejection) can run
    // — the actual state change is handled by the metadata side-effect
    // engine, which owns the backing unique index lifecycle.
    const {
      isUnique: _droppedIsUnique,
      isSearchable: _droppedIsSearchable,
      ...persistedUpdate
    } = update;

    if (Object.keys(persistedUpdate).length === 0) {
      return;
    }

    await fieldMetadataRepository.update(
      { id: entityId, workspaceId },
      persistedUpdate,
    );
  }

  async executeForWorkspaceSchema(
    context: WorkspaceMigrationActionRunnerContext<FlatUpdateFieldAction>,
  ): Promise<void> {
    const {
      flatAction,
      queryRunner,
      allFlatEntityMaps: {
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatSearchFieldMetadataMaps,
        flatIndexMaps,
      },
      workspaceId,
      getSearchFieldMetadatasByTsVectorFieldId,
      shouldDeferActions,
    } = context;
    const { entityId, update } = flatAction;

    const currentFlatFieldMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: entityId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (isMorphRelationHead(currentFlatFieldMetadata)) {
      return;
    }

    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityMaps: flatObjectMetadataMaps,
      flatEntityId: currentFlatFieldMetadata.objectMetadataId,
    });

    const { schemaName, tableName } = getWorkspaceSchemaContextForMigration({
      workspaceId,
      objectMetadata: flatObjectMetadata,
    });

    const optimisticFlatFieldMetadata = structuredClone(
      currentFlatFieldMetadata,
    );

    let wasDefaultValueHandledByEnumUpdate = false;

    if (
      isCompositeFlatFieldMetadata(currentFlatFieldMetadata) &&
      (isDefined(update.name) ||
        update.defaultValue !== undefined ||
        update.isNullable !== undefined)
    ) {
      // A workspace that a column-adding upgrade command has not reached yet lacks some sub-field columns.
      await this.workspaceSchemaManagerService.columnManager.addColumns({
        queryRunner,
        schemaName,
        tableName,
        columnDefinitions: getCompositePropertiesWithColumns(
          currentFlatFieldMetadata.type,
        ).map((compositeProperty) =>
          generateCompositeColumnDefinition({
            compositeProperty,
            parentFlatFieldMetadata: currentFlatFieldMetadata,
            flatObjectMetadata,
            workspaceId,
          }),
        ),
        shouldSkipExistingColumns: true,
      });
    }

    if (isDefined(update.name)) {
      await this.handleFieldNameUpdate({
        queryRunner,
        schemaName,
        tableName,
        flatFieldMetadata: optimisticFlatFieldMetadata,
        update,
        toName: update.name,
      });
      optimisticFlatFieldMetadata.name = update.name;
    }

    // Before the option table exists there are no option rows, so the enum follows the options of the update.
    // TODO: drop the options fallback once every instance has run the 2.56 option table command, with the options column drop.
    const enumChange = !isEnumFlatFieldMetadata(currentFlatFieldMetadata)
      ? undefined
      : (context.fieldMetadataOptionEnumChanges?.get(
          currentFlatFieldMetadata.universalIdentifier,
        ) ??
        (isDefined(update.options) && !isFieldMetadataOptionEntityAvailable()
          ? {
              fromOptionRows: fromFieldMetadataOptionsToOptionRows(
                currentFlatFieldMetadata.options,
              ),
              toOptionRows: fromFieldMetadataOptionsToOptionRows(
                update.options,
              ),
            }
          : undefined));

    if (isDefined(enumChange)) {
      // Rebuilding the enum recreates the column, so the new default value goes with it.
      const wasEnumChanged =
        await this.fieldMetadataOptionEnumSchemaService.applyEnumChange({
          enumChange,
          flatFieldMetadata:
            update.defaultValue !== undefined
              ? {
                  ...optimisticFlatFieldMetadata,
                  defaultValue: update.defaultValue,
                }
              : optimisticFlatFieldMetadata,
          flatObjectMetadata,
          queryRunner,
          workspaceId,
        });

      wasDefaultValueHandledByEnumUpdate =
        wasEnumChanged && update.defaultValue !== undefined;
    }

    if (isDefined(update.options)) {
      optimisticFlatFieldMetadata.options = update.options;
    }

    if (update.defaultValue !== undefined) {
      if (wasDefaultValueHandledByEnumUpdate) {
        optimisticFlatFieldMetadata.defaultValue = update.defaultValue;
      } else {
        await this.handleFieldDefaultValueUpdate({
          queryRunner,
          schemaName,
          tableName,
          flatFieldMetadata: optimisticFlatFieldMetadata,
          toDefaultValue: update.defaultValue,
          update,
        });
        optimisticFlatFieldMetadata.defaultValue = update.defaultValue;
      }
    }

    if (update.isNullable !== undefined) {
      const toIsNullable = update.isNullable ?? true;

      await this.handleFieldNullableUpdate({
        queryRunner,
        schemaName,
        tableName,
        flatFieldMetadata: optimisticFlatFieldMetadata,
        toIsNullable,
      });
      optimisticFlatFieldMetadata.isNullable = toIsNullable;
    }

    if (isDefined(update.settings)) {
      // Handle onDelete change (for morph/relation fields) order matters
      if (isMorphOrRelationFlatFieldMetadata(optimisticFlatFieldMetadata)) {
        const foreignKeyRebuild = computeForeignKeyRebuild({
          flatFieldMetadata: currentFlatFieldMetadata,
          updatedSettings: update.settings,
        });

        if (isDefined(foreignKeyRebuild)) {
          const joinColumnName = computeMorphOrRelationFieldJoinColumnName({
            name: optimisticFlatFieldMetadata.name,
          });
          const foreignKeyName =
            await this.workspaceSchemaManagerService.foreignKeyManager.getForeignKeyName(
              {
                queryRunner,
                schemaName,
                tableName,
                columnName: joinColumnName,
              },
            );

          if (
            !isDefined(foreignKeyName) &&
            !foreignKeyRebuild.isRelationTypeSwitch
          ) {
            throw new WorkspaceMigrationActionExecutionException({
              message: 'Foreign key not found',
              code: WorkspaceMigrationActionExecutionExceptionCode.NOT_SUPPORTED,
            });
          }

          if (isDefined(foreignKeyName)) {
            await this.workspaceSchemaManagerService.foreignKeyManager.dropForeignKey(
              {
                queryRunner,
                schemaName,
                tableName,
                foreignKeyName,
              },
            );

            const targetFlatObjectMetadata =
              findFlatEntityByIdInFlatEntityMapsOrThrow({
                flatEntityId:
                  optimisticFlatFieldMetadata.relationTargetObjectMetadataId,
                flatEntityMaps: flatObjectMetadataMaps,
              });

            await this.workspaceSchemaManagerService.foreignKeyManager.createForeignKey(
              {
                queryRunner,
                schemaName,
                foreignKey: {
                  tableName,
                  columnName: joinColumnName,
                  referencedTableName: computeObjectTargetTable(
                    targetFlatObjectMetadata,
                  ),
                  referencedColumnName: 'id',
                  onDelete: foreignKeyRebuild.onDelete,
                },
                isNotValid:
                  shouldDeferActions && !foreignKeyRebuild.isRelationTypeSwitch,
              },
            );
          }
        }
      }
    }

    if (
      flatAction.rebuildSearchVector === true &&
      isFlatFieldMetadataOfType(
        optimisticFlatFieldMetadata,
        FieldMetadataType.TS_VECTOR,
      )
    ) {
      const searchVectorAsExpression =
        resolveSearchVectorAsExpressionForTsVectorField({
          tsVectorFieldMetadataId: optimisticFlatFieldMetadata.id,
          objectFlatFieldMetadatas: findManyFlatEntityByIdInFlatEntityMaps({
            flatEntityMaps: flatFieldMetadataMaps,
            flatEntityIds: flatObjectMetadata.fieldIds,
          }),
          flatSearchFieldMetadataMaps,
          getSearchFieldMetadatasByTsVectorFieldId,
        });

      const columnDefinitions = generateColumnDefinitions({
        flatFieldMetadata: optimisticFlatFieldMetadata,
        flatObjectMetadata,
        workspaceId,
        searchVectorAsExpression,
      });

      await this.workspaceSchemaManagerService.columnManager.dropColumns({
        queryRunner,
        schemaName,
        tableName,
        columnNames: [optimisticFlatFieldMetadata.name],
      });
      await this.workspaceSchemaManagerService.columnManager.addColumns({
        queryRunner,
        schemaName,
        tableName,
        columnDefinitions,
      });

      const [searchVectorFlatIndexMetadata] = findFieldRelatedIndexes({
        flatFieldMetadata: optimisticFlatFieldMetadata,
        flatObjectMetadata,
        flatIndexMaps,
      });

      if (isDefined(searchVectorFlatIndexMetadata)) {
        await createIndexInWorkspaceSchema({
          flatIndexMetadata: searchVectorFlatIndexMetadata,
          flatObjectMetadata,
          flatFieldMetadataMaps,
          workspaceSchemaManagerService: this.workspaceSchemaManagerService,
          queryRunner,
          workspaceId,
        });
      }
    }
  }

  private async handleFieldNameUpdate({
    flatFieldMetadata,
    queryRunner,
    schemaName,
    tableName,
    toName,
  }: NameUpdateHandlerArgs) {
    const fromName = flatFieldMetadata.name;

    if (isCompositeFlatFieldMetadata(flatFieldMetadata)) {
      for (const property of getCompositePropertiesWithColumns(
        flatFieldMetadata.type,
      )) {
        if (isMorphOrRelationFieldMetadataType(property.type)) {
          throw new WorkspaceMigrationActionExecutionException({
            message:
              'Relation field metadata in composite type is not supported yet',
            code: WorkspaceMigrationActionExecutionExceptionCode.NOT_SUPPORTED,
          });
        }

        const fromCompositeColumnName = computeCompositeColumnName(
          fromName,
          property,
        );
        const toCompositeColumnName = computeCompositeColumnName(
          toName,
          property,
        );

        await this.workspaceSchemaManagerService.columnManager.renameColumn({
          queryRunner,
          schemaName,
          tableName,
          oldColumnName: fromCompositeColumnName,
          newColumnName: toCompositeColumnName,
        });
      }
    } else if (isMorphOrRelationFlatFieldMetadata(flatFieldMetadata)) {
      if (
        flatFieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE
      ) {
        await this.workspaceSchemaManagerService.columnManager.renameColumn({
          queryRunner,
          schemaName,
          tableName,
          oldColumnName: computeMorphOrRelationFieldJoinColumnName({
            name: fromName,
          }),
          newColumnName: computeMorphOrRelationFieldJoinColumnName({
            name: toName,
          }),
        });
      }
    } else {
      await this.workspaceSchemaManagerService.columnManager.renameColumn({
        queryRunner,
        schemaName,
        tableName,
        oldColumnName: fromName,
        newColumnName: toName,
      });
    }

    const enumOperations = collectEnumOperationsForField({
      flatFieldMetadata,
      tableName,
      operation: EnumOperation.RENAME,
      options: {
        newFieldName: toName,
      },
    });

    await executeBatchEnumOperations({
      enumOperations,
      queryRunner,
      schemaName,
      workspaceSchemaManagerService: this.workspaceSchemaManagerService,
    });
  }

  private async handleFieldDefaultValueUpdate({
    flatFieldMetadata,
    queryRunner,
    schemaName,
    tableName,
    toDefaultValue,
  }: DefaultValueUpdateHandlerArgs) {
    if (isCompositeFlatFieldMetadata(flatFieldMetadata)) {
      const compositeType = getCompositeTypeOrThrow(flatFieldMetadata.type);

      for (const property of compositeType.properties) {
        const columnType = fieldMetadataTypeToColumnType(
          property.type,
        ) as ColumnType;

        if (isMorphOrRelationFieldMetadataType(property.type)) {
          throw new WorkspaceMigrationActionExecutionException({
            message:
              'Relation field metadata in composite type is not supported yet',
            code: WorkspaceMigrationActionExecutionExceptionCode.NOT_SUPPORTED,
          });
        }

        const compositeColumnName = computeCompositeColumnName(
          flatFieldMetadata.name,
          property,
        );
        // @ts-expect-error - TODO: fix this
        const compositeDefaultValue = toDefaultValue?.[property.name];

        const serializedNewDefaultValue = serializeDefaultValue({
          columnName: compositeColumnName,
          schemaName,
          tableName,
          columnType,
          defaultValue: compositeDefaultValue,
        });

        await this.workspaceSchemaManagerService.columnManager.alterColumnDefault(
          {
            queryRunner,
            schemaName,
            tableName,
            columnName: compositeColumnName,
            defaultValue: serializedNewDefaultValue,
          },
        );
      }

      return;
    }

    const columnType = fieldMetadataTypeToColumnType(
      flatFieldMetadata.type,
    ) as ColumnType;

    const serializedNewDefaultValue = serializeDefaultValue({
      columnName: flatFieldMetadata.name,
      schemaName,
      tableName,
      columnType,
      defaultValue: isFlatFieldMetadataOfType(
        flatFieldMetadata,
        FieldMetadataType.ICON,
      )
        ? normalizeIconDefaultValueOrThrow({
            defaultValue: toDefaultValue,
            fieldName: flatFieldMetadata.name,
          })
        : toDefaultValue,
    });

    return await this.workspaceSchemaManagerService.columnManager.alterColumnDefault(
      {
        queryRunner,
        schemaName,
        tableName,
        columnName: flatFieldMetadata.name,
        defaultValue: serializedNewDefaultValue,
      },
    );
  }

  private async handleFieldNullableUpdate({
    flatFieldMetadata,
    queryRunner,
    schemaName,
    tableName,
    toIsNullable,
  }: NullableUpdateHandlerArgs) {
    if (
      isMorphOrRelationFlatFieldMetadata(flatFieldMetadata) ||
      isFlatFieldMetadataOfType(flatFieldMetadata, FieldMetadataType.TS_VECTOR)
    ) {
      return;
    }

    if (isCompositeFlatFieldMetadata(flatFieldMetadata)) {
      const compositeType = getCompositeTypeOrThrow(flatFieldMetadata.type);

      for (const property of compositeType.properties) {
        if (isMorphOrRelationFieldMetadataType(property.type)) {
          throw new WorkspaceMigrationActionExecutionException({
            message:
              'Relation field metadata in composite type is not supported yet',
            code: WorkspaceMigrationActionExecutionExceptionCode.NOT_SUPPORTED,
          });
        }

        const compositeColumnName = computeCompositeColumnName(
          flatFieldMetadata.name,
          property,
        );
        await this.workspaceSchemaManagerService.columnManager.alterColumnNullable(
          {
            queryRunner,
            schemaName,
            tableName,
            columnName: compositeColumnName,
            isNullable: true,
          },
        );
      }

      return;
    }

    await this.workspaceSchemaManagerService.columnManager.alterColumnNullable({
      queryRunner,
      schemaName,
      tableName,
      columnName: flatFieldMetadata.name,
      isNullable: toIsNullable,
      backfillValue: toIsNullable
        ? undefined
        : serializeDefaultValue({
            columnName: flatFieldMetadata.name,
            schemaName,
            tableName,
            columnType: fieldMetadataTypeToColumnType(
              flatFieldMetadata.type,
            ) as ColumnType,
            defaultValue: flatFieldMetadata.defaultValue,
          }),
    });
  }
}
