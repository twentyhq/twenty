import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isUndefined } from '@sniptt/guards';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import {
  type ObjectRecord,
  type ObjectRecordsOperationType,
} from 'twenty-shared/types';
import {
  isDefined,
  isNonEmptyArray,
  listStoredExpressionTreeFieldNodes,
  mapById,
} from 'twenty-shared/utils';
import {
  Any,
  DeleteResult,
  In,
  InsertResult,
  type ObjectLiteral,
  UpdateResult,
} from 'typeorm';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { isRecordStockTrackedObject } from 'src/engine/core-modules/usage-limit/utils/is-record-stock-tracked-object.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type RecordAccessGroupPlanBeforeRecordDeleted } from 'src/engine/permissions/types/record-access-group-plan-before-record-deleted.type';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import uniqBy from 'lodash.uniqby';
import { FilesFieldSync } from 'src/engine/twenty-orm/field-operations/files-field-sync/files-field-sync';
import { type WorkspaceInternalContext } from 'src/engine/twenty-orm/interfaces/workspace-internal-context.interface';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { NO_RECORD_READ_RESTRICTIONS } from 'src/engine/permissions/constants/no-record-read-restrictions.constant';
import { type RecordReadRestrictions } from 'src/engine/permissions/types/record-read-restrictions.type';
import { getColumnNameToFieldMetadataIdMap } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-column-name-to-field-metadata-id.util';
import { formatData } from 'src/engine/twenty-orm/utils/format-data.util';
import { getWrittenIconFieldNames } from 'src/engine/twenty-orm/utils/get-written-icon-field-names.util';
import { mergeIconFieldValuesWithStoredRecord } from 'src/engine/twenty-orm/utils/merge-icon-field-values-with-stored-record.util';
import { formatResult } from 'src/engine/twenty-orm/utils/format-result.util';
import { formatTwentyOrmEventToDatabaseBatchEvent } from 'src/engine/twenty-orm/utils/format-twenty-orm-event-to-database-batch-event.util';
import {
  getUpdateEventRecords,
  mergeRecordWithUpdateValues,
  mergeRecordsWithUpdateValues,
} from 'src/engine/twenty-orm/utils/merge-records-with-update-values.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { getActiveValidationRules } from 'src/engine/twenty-orm/utils/get-active-validation-rules.util';
import { validateRecordsAgainstValidationRulesOrThrow } from 'src/engine/twenty-orm/utils/validate-records-against-validation-rules.util';
import {
  TwentyOrmException,
  TwentyOrmExceptionCode,
} from 'src/engine/twenty-orm/exceptions/twenty-orm.exception';
import { type QueryExecutor } from 'src/engine/workspace-query-executor/types/query-executor.type';
import {
  buildInsertStatement,
  type InsertRowValue,
} from 'src/engine/twenty-orm/sql/utils/build-insert-statement.util';
import { type ComputedTableSourcePermissions } from 'src/engine/twenty-orm/sql/utils/build-computed-table-source.util';
import { type MutationKind } from 'src/engine/twenty-orm/sql/utils/build-mutation-statement.util';
import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';
import {
  applyFindOptionsToQueryBuilder,
  normalizeFindOptionsRelations,
  splitFindOptionsOrder,
  type WorkspaceFindOptionsRelations,
  type WorkspaceFindOptions,
} from 'src/engine/twenty-orm/query-builder/utils/apply-find-options.util';
import {
  applyMutationCriteriaToQueryBuilder,
  type MutationCriteria,
} from 'src/engine/twenty-orm/query-builder/utils/apply-mutation-criteria.util';
import {
  type ObjectWhereLike,
  type OrderByConditionLike,
} from 'src/engine/twenty-orm/query-builder/types/query-builder.type';
import {
  attachToManyRelationToRecords,
  attachToOneRelationToRecords,
  collectForeignKeys,
  collectRecordIds,
} from 'src/engine/twenty-orm/repository/utils/attach-relations.util';
import {
  matchEntitiesForUpsert,
  partitionEntitiesForSave,
} from 'src/engine/twenty-orm/repository/utils/resolve-save-and-upsert.util';
import {
  getMutationEventColumnsToReturn,
  mergeReturnedUpdateTimestamp,
  mergeReturnedUpdateTimestamps,
} from 'src/engine/twenty-orm/repository/utils/update-event-records.util';
import { canUpdateRecordsInOneStatement } from 'src/engine/twenty-orm/repository/utils/can-update-records-in-one-statement.util';
import { mergeWrittenComputedColumnValues } from 'src/engine/twenty-orm/repository/utils/merge-written-computed-column-values.util';
import { writeComputedColumnPasses } from 'src/engine/twenty-orm/repository/utils/write-computed-column-passes.util';
import { type MutationUpdateValues } from 'src/engine/twenty-orm/query-builder/workspace-mutation-query-builder';
import { WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';
import { compileTwentyOrmStatement } from 'src/engine/twenty-orm/utils/compile-twenty-orm-statement.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';
import { renderReadableCondition } from 'src/engine/twenty-orm/sql/utils/render-readable-condition.util';
import { serializeJsonbWriteValue } from 'src/engine/twenty-orm/sql/utils/serialize-jsonb-write-value.util';
import { COMPUTED_COLUMN_RECORD_ALIAS } from 'src/engine/twenty-orm/table-shape/constants/computed-column-record-alias.constant';
import {
  type WorkspaceRelationShape,
  type WorkspaceStoredComputedColumnPass,
  type WorkspaceTableShape,
} from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';
import { getComputedColumnPassColumnNames } from 'src/engine/twenty-orm/table-shape/utils/get-computed-column-pass-column-names.util';

const ALWAYS_FALSE_CONDITION = '1=0';
const MUTATION_EVENT_ACTIONS_BY_KIND: Record<
  MutationKind,
  DatabaseEventAction[]
> = {
  delete: [DatabaseEventAction.DESTROYED],
  restore: [DatabaseEventAction.RESTORED],
  'soft-delete': [DatabaseEventAction.DELETED],
  update: [DatabaseEventAction.UPDATED, DatabaseEventAction.UPSERTED],
};

const OPERATION_TYPE_BY_MUTATION_KIND: Record<
  MutationKind,
  Exclude<ObjectRecordsOperationType, 'read'>
> = {
  delete: 'destroy',
  restore: 'softDelete',
  'soft-delete': 'softDelete',
  update: 'update',
};

type PreparedRecordUpdate = {
  id: string;
  setColumns: Record<string, unknown>;
  recordBefore: ObjectRecord | undefined;
};

type WrittenRecordsValidator = {
  shouldReadRecordsBeforeWrite: boolean;
  validate: (args: {
    writtenRecords: ObjectRecord[];
    recordsBeforeWrite: ObjectRecord[];
  }) => Promise<void>;
};

type WorkspaceRepositoryOptions<TEntity extends ObjectLiteral> = {
  tableShape: WorkspaceTableShape;
  flatObjectMetadata: FlatObjectMetadata;
  internalContext: WorkspaceInternalContext;
  authContext: WorkspaceAuthContext;
  executor: QueryExecutor;
  permissionsPrincipals: PermissionsPrincipalsWithRolesContext | undefined;
  shouldBypassPermissionChecks: boolean;
  // Suppresses database events and their snapshot SELECT, for bulk system writes only: webhooks, workflow triggers
  // and timeline activities will NOT fire
  shouldSkipEventEmission: boolean;
  tableShapeByObjectMetadataId: (
    objectMetadataId: string,
  ) => WorkspaceTableShape;
  flatObjectMetadataByObjectMetadataId: (
    objectMetadataId: string,
  ) => FlatObjectMetadata;
  getRepositoryForObjectMetadataId: <
    Entity extends ObjectLiteral = ObjectRecord,
  >(
    objectMetadataId: string,
  ) => WorkspaceRepository<Entity>;
  isTransactional: boolean;
  runInNewTransaction: <T>(
    work: (transactionalRepository: WorkspaceRepository<TEntity>) => Promise<T>,
  ) => Promise<T>;
};

export class WorkspaceRepository<TEntity extends ObjectLiteral = ObjectRecord> {
  private readonly options: WorkspaceRepositoryOptions<TEntity>;

  private _filesFieldSync?: FilesFieldSync;

  constructor(options: WorkspaceRepositoryOptions<TEntity>) {
    this.options = options;
  }

  private get recordReadRestrictions(): RecordReadRestrictions {
    const { permissionsPrincipals, shouldBypassPermissionChecks } =
      this.options;

    if (shouldBypassPermissionChecks || !isDefined(permissionsPrincipals)) {
      return NO_RECORD_READ_RESTRICTIONS;
    }

    return this.options.internalContext.recordReadRestrictions;
  }

  private get filesFieldSync(): FilesFieldSync {
    return (this._filesFieldSync ??= new FilesFieldSync(
      this.options.internalContext,
    ));
  }

  async executeRaw<T extends Record<string, unknown>>(
    sql: string,
    parameters: Record<string, unknown>,
  ): Promise<T[]> {
    const compiled = compileTwentyOrmStatement({ sql, parameters });

    return this.options.executor.execute(compiled) as Promise<T[]>;
  }

  createQueryBuilder(alias?: string): WorkspaceSelectQueryBuilder {
    return new WorkspaceSelectQueryBuilder(
      alias ?? this.options.tableShape.nameSingular,
      {
        tableShape: this.options.tableShape,
        executor: this.options.executor,
        recordReadRestrictions: this.recordReadRestrictions,
        featureFlagsMap: this.options.internalContext.featureFlagsMap,
        tableShapeByObjectMetadataId: this.options.tableShapeByObjectMetadataId,
        onBeforeExecute: (queryBuilder) => this.onBeforeExecute(queryBuilder),
        formatResult: (records) => this.formatResult(records),
      },
    );
  }

  formatResult<T>(records: unknown): T {
    return formatResult<T>(
      records,
      this.options.flatObjectMetadata,
      this.options.internalContext.flatObjectMetadataMaps,
      this.options.internalContext.flatFieldMetadataMaps,
    );
  }

  // Strip undefined like TypeORM does, so they neither throw as unknown fields nor bind as NULL
  private formatWriteData(
    data: Partial<ObjectRecord>,
  ): Record<string, unknown> {
    const definedData = Object.fromEntries(
      Object.entries(data).filter(([, value]) => value !== undefined),
    );

    return formatData(
      definedData,
      this.options.flatObjectMetadata,
      this.options.internalContext.flatFieldMetadataMaps,
    );
  }

  async applyWriteRowLevelPermissions(
    queryBuilder: WorkspaceSelectQueryBuilder,
    kind: MutationKind,
  ): Promise<void> {
    await this.applyRowLevelPermissionPredicates(
      queryBuilder,
      OPERATION_TYPE_BY_MUTATION_KIND[kind],
    );
  }

  get internalContext(): WorkspaceInternalContext {
    return this.options.internalContext;
  }

  getRepositoryForObjectMetadataId<Entity extends ObjectLiteral = ObjectRecord>(
    objectMetadataId: string,
  ): WorkspaceRepository<Entity> {
    return this.options.getRepositoryForObjectMetadataId<Entity>(
      objectMetadataId,
    );
  }

  async find(options?: WorkspaceFindOptions): Promise<TEntity[]> {
    const records = await applyFindOptionsToQueryBuilder(
      this.createQueryBuilder(),
      options,
    ).getMany<ObjectRecord>();

    if (isDefined(options?.relations)) {
      await this.loadRelations(
        records,
        normalizeFindOptionsRelations(options.relations),
        options.withDeleted ?? false,
        splitFindOptionsOrder(this.options.tableShape, options.order)
          .orderByRelationFieldName,
      );
    }

    return records as unknown as TEntity[];
  }

  async findBy(where: ObjectWhereLike | ObjectWhereLike[]): Promise<TEntity[]> {
    return this.find({ where });
  }

  async findAndCount(
    options?: WorkspaceFindOptions,
  ): Promise<[TEntity[], number]> {
    const records = await this.find(options);
    const totalCount = await this.count(options);

    return [records, totalCount];
  }

  async findAndCountBy(
    where: ObjectWhereLike | ObjectWhereLike[],
  ): Promise<[TEntity[], number]> {
    return this.findAndCount({ where });
  }

  async findOne(options?: WorkspaceFindOptions): Promise<TEntity | null> {
    if (!isDefined(options?.where)) {
      throw new TwentyOrmException(
        'findOne requires a "where" condition',
        TwentyOrmExceptionCode.INVALID_PARAMETER,
      );
    }

    const record = await applyFindOptionsToQueryBuilder(
      this.createQueryBuilder(),
      options,
    ).getOne<ObjectRecord>();

    if (isDefined(record) && isDefined(options?.relations)) {
      await this.loadRelations(
        [record],
        normalizeFindOptionsRelations(options.relations),
        options.withDeleted ?? false,
        splitFindOptionsOrder(this.options.tableShape, options.order)
          .orderByRelationFieldName,
      );
    }

    return record as unknown as TEntity | null;
  }

  async findOneBy(
    where: ObjectWhereLike | ObjectWhereLike[],
  ): Promise<TEntity | null> {
    return this.findOne({ where });
  }

  async findOneOrFail(options?: WorkspaceFindOptions): Promise<TEntity> {
    const record = await this.findOne(options);

    if (!isDefined(record)) {
      throw new TwentyOrmException(
        `No "${this.options.tableShape.nameSingular}" record matches the given criteria`,
        TwentyOrmExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    return record;
  }

  async findOneByOrFail(
    where: ObjectWhereLike | ObjectWhereLike[],
  ): Promise<TEntity> {
    return this.findOneOrFail({ where });
  }

  async count(options?: WorkspaceFindOptions): Promise<number> {
    return applyFindOptionsToQueryBuilder(
      this.createQueryBuilder(),
      options,
    ).getCount();
  }

  async countBy(where: ObjectWhereLike | ObjectWhereLike[]): Promise<number> {
    return this.count({ where });
  }

  async exists(options?: WorkspaceFindOptions): Promise<boolean> {
    const queryBuilder = applyFindOptionsToQueryBuilder(
      this.createQueryBuilder(),
      {
        where: options?.where,
        withDeleted: options?.withDeleted,
      },
    );

    queryBuilder.select(['id']);

    return isDefined(await queryBuilder.getRawOne());
  }

  async existsBy(where: ObjectWhereLike | ObjectWhereLike[]): Promise<boolean> {
    return this.exists({ where });
  }

  async minimum(
    columnName: string,
    where?: ObjectWhereLike | ObjectWhereLike[],
  ): Promise<number | null> {
    return this.aggregate('MIN', columnName, where);
  }

  async maximum(
    columnName: string,
    where?: ObjectWhereLike | ObjectWhereLike[],
  ): Promise<number | null> {
    return this.aggregate('MAX', columnName, where);
  }

  async sum(
    columnName: string,
    where?: ObjectWhereLike | ObjectWhereLike[],
  ): Promise<number | null> {
    return this.aggregate('SUM', columnName, where);
  }

  async average(
    columnName: string,
    where?: ObjectWhereLike | ObjectWhereLike[],
  ): Promise<number | null> {
    return this.aggregate('AVG', columnName, where);
  }

  private async aggregate(
    sqlFunction: 'MIN' | 'MAX' | 'SUM' | 'AVG',
    columnName: string,
    where?: ObjectWhereLike | ObjectWhereLike[],
  ): Promise<number | null> {
    if (
      !isDefined(this.options.tableShape.columnShapeByColumnName[columnName])
    ) {
      throw new TwentyOrmException(
        `Column "${columnName}" does not exist on "${this.options.tableShape.nameSingular}"`,
        TwentyOrmExceptionCode.UNKNOWN_COLUMN,
      );
    }

    const queryBuilder = applyFindOptionsToQueryBuilder(
      this.createQueryBuilder(),
      isDefined(where) ? { where } : undefined,
    );

    queryBuilder.select([]);
    queryBuilder.addSelect(
      `${sqlFunction}(${escapeIdentifier(
        this.options.tableShape.nameSingular,
      )}.${escapeIdentifier(columnName)})`,
      'value',
    );

    const row = await queryBuilder.getRawOne<{
      value: string | number | null;
    }>();

    return isDefined(row?.value) ? Number(row.value) : null;
  }

  private async loadRelations(
    records: ObjectRecord[],
    relations: WorkspaceFindOptionsRelations,
    withDeleted: boolean,
    orderByRelationFieldName: Record<string, OrderByConditionLike> = {},
  ): Promise<void> {
    if (records.length === 0) {
      return;
    }

    for (const [fieldName, nested] of Object.entries(relations)) {
      if (nested === false) {
        continue;
      }

      const relationShape =
        this.options.tableShape.relationShapeByFieldName[fieldName];

      if (!isDefined(relationShape)) {
        throw new TwentyOrmException(
          `Relation "${fieldName}" does not exist on "${this.options.tableShape.nameSingular}"`,
          TwentyOrmExceptionCode.UNKNOWN_RELATION,
        );
      }

      const nestedRelations = typeof nested === 'object' ? nested : undefined;
      const targetRepository = this.options.getRepositoryForObjectMetadataId(
        relationShape.targetObjectMetadataId,
      );

      if (relationShape.relationType === RelationType.MANY_TO_ONE) {
        await this.attachToOneRelation({
          records,
          fieldName,
          joinColumnName: relationShape.joinColumnName,
          targetRepository,
          nestedRelations,
        });
      } else if (relationShape.relationType === RelationType.ONE_TO_MANY) {
        await this.attachToManyRelation({
          records,
          fieldName,
          relationShape,
          targetRepository,
          nestedRelations,
          withDeleted,
          order: orderByRelationFieldName[fieldName],
        });
      } else {
        throw new TwentyOrmException(
          `Loading "${relationShape.relationType}" relations through find is not supported yet`,
          TwentyOrmExceptionCode.UNSUPPORTED_OPERATION,
        );
      }
    }
  }

  private async attachToOneRelation({
    records,
    fieldName,
    joinColumnName,
    targetRepository,
    nestedRelations,
  }: {
    records: ObjectRecord[];
    fieldName: string;
    joinColumnName?: string;
    targetRepository: WorkspaceRepository;
    nestedRelations?: WorkspaceFindOptionsRelations;
  }): Promise<void> {
    if (!isDefined(joinColumnName)) {
      throw new TwentyOrmException(
        `Relation "${fieldName}" has no join column to resolve`,
        TwentyOrmExceptionCode.UNKNOWN_RELATION,
      );
    }

    const foreignKeys = collectForeignKeys(records, joinColumnName);

    const targets =
      foreignKeys.length > 0
        ? await targetRepository.find({
            where: { id: In(foreignKeys) },
            withDeleted: true,
            relations: nestedRelations,
          })
        : [];

    attachToOneRelationToRecords({
      records,
      fieldName,
      joinColumnName,
      targets,
    });
  }

  private async attachToManyRelation({
    records,
    fieldName,
    relationShape,
    targetRepository,
    nestedRelations,
    withDeleted,
    order,
  }: {
    records: ObjectRecord[];
    fieldName: string;
    relationShape: WorkspaceRelationShape;
    targetRepository: WorkspaceRepository;
    nestedRelations?: WorkspaceFindOptionsRelations;
    withDeleted: boolean;
    order?: OrderByConditionLike;
  }): Promise<void> {
    const inverseForeignKeyColumnName =
      this.resolveInverseForeignKeyColumnName(relationShape);

    const parentIds = collectRecordIds(records);

    const children =
      parentIds.length > 0
        ? await targetRepository.find({
            where: { [inverseForeignKeyColumnName]: In(parentIds) },
            relations: nestedRelations,
            withDeleted,
            order,
          })
        : [];

    attachToManyRelationToRecords({
      records,
      fieldName,
      inverseForeignKeyColumnName,
      children,
    });
  }

  private resolveInverseForeignKeyColumnName(
    relationShape: WorkspaceRelationShape,
  ): string {
    const targetTableShape = this.options.tableShapeByObjectMetadataId(
      relationShape.targetObjectMetadataId,
    );

    const inverseRelationShape = Object.values(
      targetTableShape.relationShapeByFieldName,
    ).find(
      (candidate) =>
        candidate.fieldMetadataId === relationShape.targetFieldMetadataId,
    );

    if (!isDefined(inverseRelationShape?.joinColumnName)) {
      throw new TwentyOrmException(
        `Could not resolve the inverse foreign key for a to-many relation on "${this.options.tableShape.nameSingular}"`,
        TwentyOrmExceptionCode.UNKNOWN_RELATION,
      );
    }

    return inverseRelationShape.joinColumnName;
  }

  async insert(
    entityOrEntities: Partial<ObjectRecord> | Partial<ObjectRecord>[],
    options?: { onConflictDoNothing?: boolean },
  ): Promise<InsertResult> {
    const records = Array.isArray(entityOrEntities)
      ? entityOrEntities
      : [entityOrEntities];

    const { identifiers, generatedMaps, raw } = await this.runInsert({
      records,
      columnsToReturn: this.options.shouldBypassPermissionChecks
        ? Object.keys(this.options.tableShape.columnShapeByColumnName)
        : ['id'],
      onConflictDoNothing: options?.onConflictDoNothing,
    });

    const insertResult = new InsertResult();

    insertResult.identifiers = identifiers;
    insertResult.generatedMaps = generatedMaps;
    insertResult.raw = raw;

    return insertResult;
  }

  async update(
    criteria: MutationCriteria,
    partialEntity: Partial<ObjectRecord>,
    options?: { columnsToReturn?: string[] },
  ): Promise<UpdateResult> {
    const records = await this.runMutation({
      selectQueryBuilder: applyMutationCriteriaToQueryBuilder(
        this.createQueryBuilder(),
        criteria,
      ),
      rowLevelPermissionsApplied: false,
      kind: 'update',
      columnsToReturn: options?.columnsToReturn ?? ['id'],
      data: partialEntity,
    });

    return this.buildUpdateResult(records);
  }

  async updateMany(
    inputs: { criteria: string; partialEntity: Partial<ObjectRecord> }[],
  ): Promise<UpdateResult> {
    if (inputs.length > QUERY_MAX_RECORDS) {
      throw new TwentyOrmException(
        `Cannot update more than ${QUERY_MAX_RECORDS} records at once`,
        TwentyOrmExceptionCode.TOO_MANY_RECORDS_TO_UPDATE,
        {
          userFriendlyMessage: msg`You can only update up to ${QUERY_MAX_RECORDS} records at once.`,
        },
      );
    }

    const { generatedMaps, raw } = await this.runBatchUpdate({
      inputs: inputs.map((input) => ({
        id: input.criteria,
        data: input.partialEntity,
      })),
      columnsToReturn: ['id'],
    });

    const updateResult = new UpdateResult();

    updateResult.raw = raw;
    updateResult.affected = raw.length;
    updateResult.generatedMaps = generatedMaps;

    return updateResult;
  }

  async delete(
    criteria: MutationCriteria,
    options?: { columnsToReturn?: string[] },
  ): Promise<DeleteResult> {
    const records = await this.runMutation({
      selectQueryBuilder: applyMutationCriteriaToQueryBuilder(
        this.createQueryBuilder(),
        criteria,
      ),
      rowLevelPermissionsApplied: false,
      kind: 'delete',
      columnsToReturn: options?.columnsToReturn ?? ['id'],
    });

    const deleteResult = new DeleteResult();

    deleteResult.raw = records;
    deleteResult.affected = records.length;

    return deleteResult;
  }

  async softDelete(criteria: MutationCriteria): Promise<UpdateResult> {
    const records = await this.runMutation({
      selectQueryBuilder: applyMutationCriteriaToQueryBuilder(
        this.createQueryBuilder(),
        criteria,
      ),
      rowLevelPermissionsApplied: false,
      kind: 'soft-delete',
      columnsToReturn: ['id'],
    });

    return this.buildUpdateResult(records);
  }

  async restore(criteria: MutationCriteria): Promise<UpdateResult> {
    const records = await this.runMutation({
      selectQueryBuilder: applyMutationCriteriaToQueryBuilder(
        this.createQueryBuilder(),
        criteria,
      ),
      rowLevelPermissionsApplied: false,
      kind: 'restore',
      columnsToReturn: ['id'],
    });

    return this.buildUpdateResult(records);
  }

  private buildUpdateResult(records: ObjectRecord[]): UpdateResult {
    const updateResult = new UpdateResult();

    updateResult.raw = records;
    updateResult.affected = records.length;
    updateResult.generatedMaps = records;

    return updateResult;
  }

  private runAtomically<T>(
    work: (repository: WorkspaceRepository<TEntity>) => Promise<T>,
  ): Promise<T> {
    return this.options.isTransactional
      ? work(this)
      : this.options.runInNewTransaction(work);
  }

  private async runWithValidationRules<TResult>({
    write,
    inputRecordIds,
  }: {
    write: (
      repository: WorkspaceRepository<TEntity>,
      writtenRecordsValidator?: WrittenRecordsValidator,
    ) => Promise<TResult>;
    inputRecordIds?: (string | undefined)[];
  }): Promise<TResult> {
    const validationRules = getActiveValidationRules({
      flatValidationRuleMaps:
        this.options.internalContext.flatValidationRuleMaps,
      objectMetadataId: this.options.flatObjectMetadata.id,
    });

    if (validationRules.length === 0) {
      // A formula computed on write is part of the record: both are saved, or neither
      return this.getWriteTimeComputedColumnNames().length > 0 ||
        (await this.options.internalContext.recordAccessGroupWrite.isWriteTransactionRequired(
          this.buildRecordAccessGroupWriteTarget(),
        ))
        ? this.runAtomically((repository) => write(repository))
        : write(this);
    }

    const shouldReadRecordsBeforeWrite = validationRules.some(({ tree }) =>
      listStoredExpressionTreeFieldNodes({ tree }).some(
        ({ isPreviousValue }) => isPreviousValue,
      ),
    );

    return this.runAtomically((repository) =>
      write(repository, {
        shouldReadRecordsBeforeWrite,
        validate: ({ writtenRecords, recordsBeforeWrite }) =>
          validateRecordsAgainstValidationRulesOrThrow({
            repository,
            tableShape: this.options.tableShape,
            validationRules,
            writtenRecords,
            recordsBeforeWrite,
            inputRecordIds,
          }),
      }),
    );
  }

  private async findExistingIds(ids: string[]): Promise<Set<string>> {
    if (ids.length === 0) {
      return new Set<string>();
    }

    const { schemaName, tableName } = this.options.tableShape;
    const rows = await this.executeRaw<{ id: string }>(
      `SELECT "id" FROM ${escapeIdentifier(schemaName)}.${escapeIdentifier(
        tableName,
      )} WHERE "id" IN (:...ids)`,
      { ids },
    );

    return new Set(rows.map((row) => row.id));
  }

  async save(
    entityOrEntities: Partial<ObjectRecord> | Partial<ObjectRecord>[],
  ): Promise<TEntity[]> {
    const entities = Array.isArray(entityOrEntities)
      ? entityOrEntities
      : [entityOrEntities];

    this.assertNoNestedRelationObjects(entities);

    if (entities.length === 0) {
      return [];
    }

    return this.runAtomically(async (repository) => {
      const existingIds = await repository.findExistingIds(
        entities.map((entity) => entity.id).filter(isNonEmptyString),
      );

      const { toUpdate, toInsert } = partitionEntitiesForSave(
        entities,
        existingIds,
      );

      if (toUpdate.length > 0) {
        await repository.runBatchUpdate({
          inputs: toUpdate.flatMap((entity) =>
            isNonEmptyString(entity.id)
              ? [{ id: entity.id, data: entity }]
              : [],
          ),
          columnsToReturn: ['id'],
        });
      }

      const insertedIds =
        toInsert.length > 0
          ? (
              await repository.runInsert({
                records: toInsert,
                columnsToReturn: ['id'],
              })
            ).identifiers.map((identifier) => identifier.id)
          : [];

      const savedIds = [
        ...toUpdate.map((entity) => entity.id).filter(isNonEmptyString),
        ...insertedIds.filter(isNonEmptyString),
      ];

      const savedById = new Map(
        savedIds.length > 0
          ? (
              await repository.find({
                where: { id: In(savedIds) },
                withDeleted: true,
              })
            ).map((record) => [record.id, record])
          : [],
      );

      let insertCursor = 0;

      return entities.flatMap((entity) => {
        const savedId =
          isNonEmptyString(entity.id) && existingIds.has(entity.id)
            ? entity.id
            : insertedIds[insertCursor++];
        const record = isNonEmptyString(savedId)
          ? savedById.get(savedId)
          : undefined;

        return isDefined(record) ? [record] : [];
      }) as unknown as TEntity[];
    });
  }

  async upsert(
    entityOrEntities: Partial<ObjectRecord> | Partial<ObjectRecord>[],
    conflictPathsOrOptions: string[] | { conflictPaths: string[] },
  ): Promise<InsertResult> {
    const entities = Array.isArray(entityOrEntities)
      ? entityOrEntities
      : [entityOrEntities];

    this.assertNoNestedRelationObjects(entities);

    const conflictPaths = Array.isArray(conflictPathsOrOptions)
      ? conflictPathsOrOptions
      : conflictPathsOrOptions.conflictPaths;

    if (conflictPaths.length === 0) {
      throw new TwentyOrmException(
        'upsert requires at least one conflict path',
        TwentyOrmExceptionCode.INVALID_PARAMETER,
      );
    }

    if (entities.length === 0) {
      return new InsertResult();
    }

    return this.runAtomically(async (repository) => {
      const conflictWhere = entities.map((entity) =>
        Object.fromEntries(
          conflictPaths.map((path) => [path, entity[path] ?? null]),
        ),
      );

      const existingRecords = await applyFindOptionsToQueryBuilder(
        repository.buildBypassingEventSelectQueryBuilder(
          repository.options.tableShape.nameSingular,
        ),
        { where: conflictWhere, withDeleted: true },
      ).getMany<ObjectRecord>();

      const { toUpdate, toInsert } = matchEntitiesForUpsert(
        entities,
        existingRecords,
        conflictPaths,
      );

      const emptyOutcome = { identifiers: [], generatedMaps: [], raw: [] };

      const updateOutcome =
        toUpdate.length > 0
          ? await repository.runBatchUpdate({
              inputs: toUpdate.map((match) => ({
                id: match.id,
                data: match.entity,
              })),
              columnsToReturn: ['id'],
            })
          : emptyOutcome;

      const insertOutcome =
        toInsert.length > 0
          ? await repository.runInsert({
              records: toInsert,
              columnsToReturn: ['id'],
            })
          : emptyOutcome;

      const insertResult = new InsertResult();

      insertResult.identifiers = [
        ...updateOutcome.identifiers,
        ...insertOutcome.identifiers,
      ];
      insertResult.generatedMaps = [
        ...updateOutcome.generatedMaps,
        ...insertOutcome.generatedMaps,
      ];
      insertResult.raw = [...updateOutcome.raw, ...insertOutcome.raw];

      return insertResult;
    });
  }

  private assertNoNestedRelationObjects(
    entities: Partial<ObjectRecord>[],
  ): void {
    for (const entity of entities) {
      for (const key of Object.keys(entity)) {
        const value = entity[key];

        if (
          isDefined(this.options.tableShape.relationShapeByFieldName[key]) &&
          typeof value === 'object' &&
          value !== null
        ) {
          throw new TwentyOrmException(
            `Writing nested relation "${key}" through the ORM v2 repository is not supported yet`,
            TwentyOrmExceptionCode.UNSUPPORTED_OPERATION,
          );
        }
      }
    }
  }

  async runInsert(args: {
    records: Partial<ObjectRecord>[];
    columnsToReturn: string[];
    onConflictDoNothing?: boolean;
  }): Promise<{
    identifiers: { id: string }[];
    generatedMaps: ObjectRecord[];
    raw: ObjectRecord[];
  }> {
    return this.runWithValidationRules({
      inputRecordIds: args.records.map((record) => record.id),
      write: (repository, writtenRecordsValidator) =>
        repository.performInsert({ ...args, writtenRecordsValidator }),
    });
  }

  private async performInsert({
    records,
    columnsToReturn,
    onConflictDoNothing,
    writtenRecordsValidator,
  }: {
    records: Partial<ObjectRecord>[];
    columnsToReturn: string[];
    onConflictDoNothing?: boolean;
    writtenRecordsValidator?: WrittenRecordsValidator;
  }): Promise<{
    identifiers: { id: string }[];
    generatedMaps: ObjectRecord[];
    raw: ObjectRecord[];
  }> {
    if (records.length === 0) {
      return { identifiers: [], generatedMaps: [], raw: [] };
    }

    const filesFieldDiff =
      this.filesFieldSync.computeFilesFieldDiffBeforeInsert(
        records,
        this.options.tableShape.nameSingular,
      );

    let filesFieldFileIds = null;
    let recordsToInsert = records;

    if (isDefined(filesFieldDiff)) {
      const enriched = await this.filesFieldSync.enrichFilesFields({
        entities: records,
        filesFieldDiffByEntityIndex: filesFieldDiff,
        workspaceId: this.options.internalContext.workspaceId,
        target: this.options.tableShape.nameSingular,
      });

      filesFieldFileIds = enriched.fileIds;
      recordsToInsert = enriched.entities as Partial<ObjectRecord>[];
    }

    const { columnNames, rows, parameters, insertedColumns, formattedRecords } =
      this.buildInsertRows(recordsToInsert);

    await this.validateWriteIsPermitted({
      operationType: 'create',
      columnsToReturn,
      updatedColumns: insertedColumns,
    });

    await this.assertCreatedRecordsMatchRowLevelPermissionsOrThrow(
      this.formatResult<ObjectRecord[]>(formattedRecords),
    );

    await this.assertRecordStockAvailable(recordsToInsert.length);

    const sql = buildInsertStatement({
      tableShape: this.options.tableShape,
      columnNames,
      rows,
      returningColumns: columnsToReturn,
      onConflictDoNothing,
    });

    const rawRows = await this.executeRaw<ObjectRecord>(sql, parameters);
    const insertedIds = rawRows.map((row) => row.id).filter(isNonEmptyString);

    // Before validation, so a rule reading a formula computed on write checks its new value
    const writeTimeComputedRecords =
      await this.writeWriteTimeComputedColumns(insertedIds);

    await this.assertCreatedRecordsMatchRowLevelPermissionsOrThrow(
      this.formatResult<ObjectRecord[]>(
        await this.findRecordsWithWriteTimeComputedColumns(
          writeTimeComputedRecords.map(mapById),
        ),
      ),
    );

    await writtenRecordsValidator?.validate({
      writtenRecords: rawRows,
      recordsBeforeWrite: [],
    });

    await this.acquireRecordStock(rawRows.length);

    if (isDefined(filesFieldFileIds)) {
      await this.filesFieldSync.updateFileEntityRecords(filesFieldFileIds);
    }

    const generatedMaps = await this.readComputedColumns({
      records: this.mergeWriteTimeComputedValues({
        records: this.formatResult<ObjectRecord[]>(rawRows),
        writeTimeComputedRecords,
        columnNames: columnsToReturn,
      }),
      columnNames: columnsToReturn,
    });

    await this.recomputeRecordAccessGroupIdsAfterWrite({
      writtenRecordIds: insertedIds,
      isRecomputingWrittenRecords: true,
      recordsBefore: [],
    });

    await this.emitCreateEvents(insertedIds);

    return {
      identifiers: insertedIds.map((id) => ({ id })),
      generatedMaps,
      raw: rawRows,
    };
  }

  async runBatchUpdate(args: {
    inputs: { id: string; data: Partial<ObjectRecord> }[];
    columnsToReturn: string[];
  }): Promise<{
    identifiers: { id: string }[];
    generatedMaps: ObjectRecord[];
    raw: ObjectRecord[];
  }> {
    return this.runWithValidationRules({
      inputRecordIds: args.inputs.map(mapById),
      write: (repository, writtenRecordsValidator) =>
        repository.performBatchUpdate({ ...args, writtenRecordsValidator }),
    });
  }

  private async performBatchUpdate({
    inputs,
    columnsToReturn,
    writtenRecordsValidator,
  }: {
    inputs: { id: string; data: Partial<ObjectRecord> }[];
    columnsToReturn: string[];
    writtenRecordsValidator?: WrittenRecordsValidator;
  }): Promise<{
    identifiers: { id: string }[];
    generatedMaps: ObjectRecord[];
    raw: ObjectRecord[];
  }> {
    if (inputs.length === 0) {
      return { identifiers: [], generatedMaps: [], raw: [] };
    }

    const writableRecordIds = await this.resolveWritableRecordIds({
      ids: inputs.map(mapById),
      operationType: 'update',
    });
    const writableInputs = inputs.filter((input) =>
      writableRecordIds.has(input.id),
    );

    if (writableInputs.length === 0) {
      return { identifiers: [], generatedMaps: [], raw: [] };
    }

    const recordsBeforeQueryBuilder = this.buildIdsEventSnapshotQueryBuilder(
      writableInputs.map(mapById),
    );

    if (this.shouldLockRecordsBeforeWrite(writtenRecordsValidator)) {
      recordsBeforeQueryBuilder.forUpdate().orderBy('id', 'ASC');
    }

    const rawRecordsBefore =
      await recordsBeforeQueryBuilder.getMany<ObjectRecord>({
        noFormatting: true,
      });
    const rawRecordBeforeById = new Map(
      rawRecordsBefore.map((record) => [record.id, record]),
    );
    const existingRecords = this.formatResult<ObjectRecord[]>(rawRecordsBefore);
    const existingRecordsMapById = Object.fromEntries(
      existingRecords.map((record) => [record.id, record]),
    );

    let recordsToUpdate = writableInputs.map((input) => input.data);
    let filesFieldFileIds = null;

    const filesFieldDiff =
      this.filesFieldSync.computeFilesFieldDiffBeforeUpsert(
        recordsToUpdate,
        this.options.tableShape.nameSingular,
        existingRecordsMapById,
      );

    if (isDefined(filesFieldDiff)) {
      const enriched = await this.filesFieldSync.enrichFilesFields({
        entities: recordsToUpdate,
        filesFieldDiffByEntityIndex: filesFieldDiff,
        workspaceId: this.options.internalContext.workspaceId,
        target: this.options.tableShape.nameSingular,
      });

      filesFieldFileIds = enriched.fileIds;
      recordsToUpdate = enriched.entities;
    }

    const latestRecordById = new Map<string, Record<string, unknown>>(
      Object.entries(existingRecordsMapById),
    );

    const records = recordsToUpdate.map((data, index) => {
      const id = writableInputs[index].id;
      const mergedData = mergeIconFieldValuesWithStoredRecord({
        data,
        storedRecord: latestRecordById.get(id),
        columnShapeByColumnName:
          this.options.tableShape.columnShapeByColumnName,
      });

      latestRecordById.set(id, {
        ...latestRecordById.get(id),
        ...Object.fromEntries(
          Object.entries(mergedData).filter(([, value]) => !isUndefined(value)),
        ),
      });

      const { id: _id, ...setColumns } = this.formatWriteData(mergedData);

      return { id, setColumns, recordBefore: rawRecordBeforeById.get(id) };
    });
    const distinctUpdatedColumns = uniqBy(
      records.map(({ setColumns }) => Object.keys(setColumns).sort()),
      (updatedColumns) => updatedColumns.join(','),
    );

    for (const updatedColumns of distinctUpdatedColumns) {
      await this.validateWriteIsPermitted({
        operationType: 'update',
        columnsToReturn,
        updatedColumns,
      });
    }

    await this.validateRLSPredicatesForUpdatedRecords(
      records.flatMap(({ setColumns, recordBefore }) =>
        isDefined(recordBefore)
          ? [{ setColumns, rawRecordBefore: recordBefore }]
          : [],
      ),
    );

    const batches = canUpdateRecordsInOneStatement({
      records,
      distinctUpdatedColumns,
      columnShapeByColumnName: this.options.tableShape.columnShapeByColumnName,
      indexMetadataIds: this.options.flatObjectMetadata.indexMetadataIds,
      flatIndexMaps: this.options.internalContext.flatIndexMaps,
    })
      ? [records]
      : records.map((record) => [record]);

    const {
      generatedMaps,
      recordsBefore,
      recordsAfter,
      writeTimeComputedRecords,
    } = await this.writeRecordBatches({
      batches,
      columnsToReturn,
    });

    await this.validateRLSPredicatesForWriteTimeComputedColumns({
      updates: records.flatMap(({ setColumns, recordBefore }) =>
        isDefined(recordBefore)
          ? [{ rawRecordBefore: recordBefore, setColumns }]
          : [],
      ),
      writeTimeComputedRecords,
    });
    await this.validateWrittenRecordsAreUpdatable(rawRecordsBefore);

    await writtenRecordsValidator?.validate({
      writtenRecords: generatedMaps,
      recordsBeforeWrite: existingRecords,
    });

    await this.recomputeRecordAccessGroupIdsAfterWrite({
      writtenRecordIds: generatedMaps
        .map((record) => record.id)
        .filter(isNonEmptyString),
      isRecomputingWrittenRecords: true,
      recordsBefore,
      updatedColumnNames: [
        ...distinctUpdatedColumns.flat(),
        ...this.getWriteTimeComputedColumnNames(),
      ],
    });

    if (isDefined(filesFieldFileIds)) {
      await this.filesFieldSync.updateFileEntityRecords(filesFieldFileIds);
    }

    this.emitMutationEvent({ kind: 'update', recordsBefore, recordsAfter });

    const updatedRecords = await this.readComputedColumns({
      records: this.mergeWriteTimeComputedValues({
        records: generatedMaps,
        writeTimeComputedRecords,
        columnNames: columnsToReturn,
      }),
      columnNames: columnsToReturn,
    });

    return {
      identifiers: updatedRecords.map((record) => ({ id: String(record.id) })),
      generatedMaps: updatedRecords,
      raw: updatedRecords,
    };
  }

  private async writeRecordBatches({
    batches,
    columnsToReturn,
  }: {
    batches: PreparedRecordUpdate[][];
    columnsToReturn: string[];
  }) {
    const recordsBefore: ObjectRecord[] = [];
    const recordsAfter: ObjectRecord[] = [];
    const generatedMaps: ObjectRecord[] = [];
    const writeTimeComputedRecords: ObjectRecord[] = [];
    const updateEventColumnsToReturn = getMutationEventColumnsToReturn({
      kind: 'update',
      columnsToReturn,
      tableShape: this.options.tableShape,
    });

    for (const batch of batches) {
      const selectQueryBuilder = this.createQueryBuilder().where({
        id: Any(batch.map(mapById)),
      });

      await this.applyRowLevelPermissionPredicates(
        selectQueryBuilder,
        'update',
      );

      const { generatedMaps: returnedRecords } = await this.morphAndExecute({
        selectQueryBuilder,
        kind: 'update',
        columnsToReturn: updateEventColumnsToReturn,
        updateValues: batch.length === 1 ? batch[0].setColumns : batch,
      });

      if (!isNonEmptyArray(returnedRecords)) {
        continue;
      }

      writeTimeComputedRecords.push(
        ...(await this.writeWriteTimeComputedColumns(
          returnedRecords.map(mapById),
        )),
      );

      const returnedRecordById = new Map(
        returnedRecords.map((record) => [record.id, record]),
      );
      const rawRecordsAfter = this.options.shouldSkipEventEmission
        ? []
        : await this.buildIdsEventSnapshotQueryBuilder(
            returnedRecords.map(mapById),
          ).getMany<ObjectRecord>({ noFormatting: true });
      const rawRecordAfterById = new Map(
        rawRecordsAfter.map((record) => [record.id, record]),
      );

      for (const { id, recordBefore, setColumns } of batch) {
        const returnedRecord = returnedRecordById.get(id);

        if (!isDefined(returnedRecord)) {
          continue;
        }

        generatedMaps.push(returnedRecord);
        if (!isDefined(recordBefore)) {
          continue;
        }

        recordsBefore.push(recordBefore);
        if (!this.options.shouldSkipEventEmission) {
          recordsAfter.push(
            mergeReturnedUpdateTimestamp({
              eventRecord: mergeRecordWithUpdateValues(
                rawRecordAfterById.get(id) ?? recordBefore,
                setColumns,
              ),
              updatedAt: returnedRecord.updatedAt,
            }),
          );
        }
      }
    }

    return {
      generatedMaps,
      recordsBefore,
      recordsAfter,
      writeTimeComputedRecords,
    };
  }

  private buildInsertRows(records: Partial<ObjectRecord>[]): {
    columnNames: string[];
    rows: InsertRowValue[][];
    parameters: Record<string, unknown>;
    insertedColumns: string[];
    formattedRecords: Record<string, unknown>[];
  } {
    const formattedRecords = records.map((record) =>
      this.formatWriteData(record),
    );

    const columnNameSet = new Set<string>();

    for (const record of formattedRecords) {
      for (const columnName of Object.keys(record)) {
        if (
          !isDefined(
            this.options.tableShape.columnShapeByColumnName[columnName],
          )
        ) {
          throw new TwentyOrmException(
            `Column "${columnName}" does not exist on "${this.options.tableShape.nameSingular}"`,
            TwentyOrmExceptionCode.UNKNOWN_COLUMN,
          );
        }
        columnNameSet.add(columnName);
      }
    }

    const columnNames = [...columnNameSet];
    const parameters: Record<string, unknown> = {};
    let parameterSequence = 0;

    const rows = formattedRecords.map((record) => {
      const valueByColumnName: Record<string, unknown> = { ...record };

      return columnNames.map((columnName): InsertRowValue => {
        if (!(columnName in valueByColumnName)) {
          return { kind: 'default' };
        }

        const parameterName = `ormInsert_${parameterSequence++}`;

        parameters[parameterName] = serializeJsonbWriteValue(
          this.options.tableShape.columnShapeByColumnName[columnName],
          valueByColumnName[columnName],
        );

        return { kind: 'parameter', parameterName };
      });
    });

    return {
      columnNames,
      rows,
      parameters,
      insertedColumns: columnNames,
      formattedRecords,
    };
  }

  private async assertRecordStockAvailable(quantity: number): Promise<void> {
    if (!isRecordStockTrackedObject(this.options.flatObjectMetadata)) {
      return;
    }

    await this.options.internalContext.recordStock.assertRecordStockAvailable({
      workspaceId: this.options.internalContext.workspaceId,
      quantity,
      flatObjectMetadataMaps:
        this.options.internalContext.flatObjectMetadataMaps,
    });
  }

  private async acquireRecordStock(quantity: number): Promise<void> {
    if (!isRecordStockTrackedObject(this.options.flatObjectMetadata)) {
      return;
    }

    await this.options.internalContext.recordStock.acquireRecordStock({
      workspaceId: this.options.internalContext.workspaceId,
      quantity,
    });
  }

  private async releaseRecordStock(quantity: number): Promise<void> {
    if (!isRecordStockTrackedObject(this.options.flatObjectMetadata)) {
      return;
    }

    await this.options.internalContext.recordStock.releaseRecordStock({
      workspaceId: this.options.internalContext.workspaceId,
      quantity,
    });
  }

  private async emitCreateEvents(insertedIds: string[]): Promise<void> {
    if (insertedIds.length === 0 || this.options.shouldSkipEventEmission) {
      return;
    }

    const recordsAfter = await this.buildIdsEventSnapshotQueryBuilder(
      insertedIds,
    ).getMany<ObjectRecord>({ noFormatting: true });

    const formattedAfter = this.formatEventRecords(recordsAfter);

    for (const action of [
      DatabaseEventAction.CREATED,
      DatabaseEventAction.UPSERTED,
    ]) {
      const event = formatTwentyOrmEventToDatabaseBatchEvent({
        action,
        objectMetadataItem: this.options.flatObjectMetadata,
        flatFieldMetadataMaps:
          this.options.internalContext.flatFieldMetadataMaps,
        workspaceId: this.options.internalContext.workspaceId,
        recordsAfter: formattedAfter,
        authContext: this.options.authContext,
      });

      if (isDefined(event)) {
        this.options.internalContext.eventEmitterService.emitDatabaseBatchEvent(
          event,
        );
      }
    }
  }

  async findRecordSnapshotsBypassingPermissions({
    ids,
    fieldNames,
  }: {
    ids: string[];
    fieldNames?: string[];
  }): Promise<ObjectRecord[]> {
    const queryBuilder = this.buildIdsEventSnapshotQueryBuilder(ids);

    if (!isDefined(fieldNames)) {
      return queryBuilder.getMany<ObjectRecord>({ noFormatting: true });
    }

    const { columnNames, columnShapeByColumnName } = this.options.tableShape;

    return queryBuilder
      .select(
        columnNames.filter((columnName) => {
          const columnShape = columnShapeByColumnName[columnName];

          return (
            columnName === 'id' ||
            columnName === 'deletedAt' ||
            (isDefined(columnShape) &&
              (fieldNames.includes(columnShape.fieldName) ||
                fieldNames.includes(
                  columnShape.compositeParentFieldName ?? '',
                )))
          );
        }),
      )
      .getMany<ObjectRecord>({ noFormatting: true });
  }

  private buildBypassingEventSelectQueryBuilder(
    alias: string,
  ): WorkspaceSelectQueryBuilder {
    return new WorkspaceSelectQueryBuilder(alias, {
      tableShape: this.options.tableShape,
      executor: this.options.executor,
      recordReadRestrictions: this.recordReadRestrictions,
      featureFlagsMap: this.options.internalContext.featureFlagsMap,
      tableShapeByObjectMetadataId: this.options.tableShapeByObjectMetadataId,
      onBeforeExecute: () => undefined,
      formatResult: (records) => this.formatResult(records),
    }).withStoredColumnsOnly();
  }

  private buildIdsEventSnapshotQueryBuilder(
    ids: string[],
  ): WorkspaceSelectQueryBuilder {
    return this.buildBypassingEventSelectQueryBuilder(
      this.options.tableShape.nameSingular,
    )
      .where({ id: Any(ids) })
      .withDeleted();
  }

  private async resolveWritableRecordIds({
    ids,
    operationType,
  }: {
    ids: string[];
    operationType: ObjectRecordsOperationType;
  }): Promise<Set<string>> {
    if (this.options.shouldBypassPermissionChecks) {
      return new Set(ids);
    }

    const queryBuilder = this.createQueryBuilder()
      .where({ id: Any(ids) })
      .withDeleted();

    await this.applyRowLevelPermissionPredicates(queryBuilder, operationType);
    queryBuilder.select(['id']);

    const rows = await queryBuilder.getMany<ObjectRecord>({
      noFormatting: true,
    });

    return new Set(rows.map((row) => String(row.id)));
  }

  async runMutation(args: {
    selectQueryBuilder: WorkspaceSelectQueryBuilder;
    rowLevelPermissionsApplied: boolean;
    kind: MutationKind;
    columnsToReturn: string[];
    data?: Partial<ObjectRecord>;
    shouldWriteAtLeastOneRecord?: boolean;
  }): Promise<ObjectRecord[]> {
    const runMutation = async (
      repository: WorkspaceRepository<TEntity>,
    ): Promise<ObjectRecord[]> => {
      const writtenRecords = await repository.runMutationOnStoredColumns({
        ...args,
        selectQueryBuilder:
          repository === this
            ? args.selectQueryBuilder
            : args.selectQueryBuilder.clone(repository.options.executor),
      });

      if (args.kind === 'delete') {
        return writtenRecords;
      }

      return repository.readComputedColumns({
        records: writtenRecords,
        columnNames: args.columnsToReturn,
      });
    };
    const isComputingOnWrite =
      (args.kind === 'update' || args.kind === 'restore') &&
      this.getWriteTimeComputedColumnNames().length > 0;

    // One transaction for the write, its formulas and their read-back: a concurrent write cannot slip in between
    return isComputingOnWrite
      ? this.runAtomically(runMutation)
      : runMutation(this);
  }

  private getWriteTimeComputedColumnNames(): string[] {
    return getComputedColumnPassColumnNames(
      this.options.tableShape.writeTimeComputedColumnPasses,
    );
  }

  // The row-level re-check skips formulas their pass left unchanged, which holds only if no write slips in after the before-image
  private shouldLockRecordsBeforeWrite(
    writtenRecordsValidator?: WrittenRecordsValidator,
  ): boolean {
    return (
      writtenRecordsValidator?.shouldReadRecordsBeforeWrite === true ||
      (!this.options.shouldBypassPermissionChecks &&
        this.getWriteTimeComputedColumnNames().length > 0)
    );
  }

  // RETURNING does not mask a field hidden on some records, so such a formula computed on write is read back too
  private async getComputedColumnNamesToReadBack(
    columnNames: string[],
  ): Promise<string[]> {
    const queryTimeColumnNames = (
      this.options.tableShape.computedColumnShapes ?? []
    )
      .map(({ columnName }) => columnName)
      .filter((columnName) => columnNames.includes(columnName));
    const writeTimeColumnNames = this.getWriteTimeComputedColumnNames().filter(
      (columnName) => columnNames.includes(columnName),
    );

    if (
      this.options.shouldBypassPermissionChecks ||
      writeTimeColumnNames.length === 0
    ) {
      return queryTimeColumnNames;
    }

    const hiddenFieldMetadataIds = new Set(
      (
        await this.options.internalContext.recordFieldPermissions.buildUnreadableFieldsSQLConditions(
          {
            principals: this.resolvePermissionsPrincipalsOrThrow(),
            objectMetadataId: this.options.flatObjectMetadata.id,
            tableAlias: this.options.tableShape.nameSingular,
          },
        )
      ).flatMap(({ fieldMetadataIds }) => fieldMetadataIds),
    );

    return [
      ...queryTimeColumnNames,
      ...writeTimeColumnNames.filter((columnName) =>
        hiddenFieldMetadataIds.has(
          this.options.tableShape.columnShapeByColumnName[columnName]
            ?.fieldMetadataId,
        ),
      ),
    ];
  }

  private mergeWriteTimeComputedValues({
    records,
    writeTimeComputedRecords,
    columnNames,
  }: {
    records: ObjectRecord[];
    writeTimeComputedRecords: ObjectRecord[];
    columnNames: string[];
  }): ObjectRecord[] {
    return mergeWrittenComputedColumnValues({
      records,
      writtenComputedRecords: writeTimeComputedRecords,
      columnNames,
      formatRecords: (rawRecords) =>
        this.formatResult<ObjectRecord[]>(rawRecords),
    });
  }

  private async writeWriteTimeComputedColumns(
    recordIds: string[],
  ): Promise<ObjectRecord[]> {
    return this.writeComputedColumnPasses({
      computedColumnPasses:
        this.options.tableShape.writeTimeComputedColumnPasses ?? [],
      recordIds,
      shouldMaintainUpdatedAt: false,
    });
  }

  private async writeComputedColumnPasses({
    computedColumnPasses,
    recordIds,
    shouldMaintainUpdatedAt,
  }: {
    computedColumnPasses: WorkspaceStoredComputedColumnPass[];
    recordIds: string[];
    shouldMaintainUpdatedAt: boolean;
  }): Promise<ObjectRecord[]> {
    return writeComputedColumnPasses({
      tableShape: this.options.tableShape,
      getTableShape: this.options.tableShapeByObjectMetadataId,
      computedColumnPasses,
      recordIds,
      shouldMaintainUpdatedAt,
      executeRaw: (sql, parameters) =>
        this.executeRaw<ObjectRecord>(sql, parameters),
    });
  }

  // For the background job: one statement per pass, written and announced only for the records whose value changes
  async recomputeStoredComputedColumns({
    recordIds,
    fieldMetadataIds,
  }: {
    recordIds: string[];
    // Left out, every formula written to a column is recomputed
    fieldMetadataIds?: string[];
  }): Promise<string[]> {
    const { columnShapeByColumnName, storedComputedColumnPasses = [] } =
      this.options.tableShape;
    const computedColumnPasses = storedComputedColumnPasses
      .map((storedComputedColumnPass) => ({
        ...storedComputedColumnPass,
        computedColumnShapes:
          storedComputedColumnPass.computedColumnShapes.filter(
            ({ columnName }) =>
              !isDefined(fieldMetadataIds) ||
              fieldMetadataIds.includes(
                columnShapeByColumnName[columnName]?.fieldMetadataId,
              ),
          ),
      }))
      .filter(({ computedColumnShapes }) => computedColumnShapes.length > 0);

    if (computedColumnPasses.length === 0 || recordIds.length === 0) {
      return [];
    }

    // A retry finds nothing left to write, so a write committed without its access refresh would never get it
    return this.runAtomically((repository) =>
      repository.recomputeComputedColumnPassesAndRefreshAccess({
        computedColumnPasses,
        recordIds,
      }),
    );
  }

  private async recomputeComputedColumnPassesAndRefreshAccess({
    computedColumnPasses,
    recordIds,
  }: {
    computedColumnPasses: WorkspaceStoredComputedColumnPass[];
    recordIds: string[];
  }): Promise<string[]> {
    const { schemaName, tableName } = this.options.tableShape;
    const computedColumnNames =
      getComputedColumnPassColumnNames(computedColumnPasses);

    const canSkipBeforeImage =
      this.options.shouldSkipEventEmission &&
      !(await this.options.internalContext.recordAccessGroupWrite.isRecordsBeforeWriteRequired(
        this.buildRecordAccessGroupWriteTarget(),
      ));

    let recordsBefore: ObjectRecord[] = [];

    // Waits for a concurrent write of these records, so each pass computes from what that write committed
    if (canSkipBeforeImage) {
      await this.executeRaw(
        `SELECT "id" FROM ${escapeIdentifier(schemaName)}.${escapeIdentifier(
          tableName,
        )} WHERE "id" = ANY(:recordIds) ORDER BY "id" FOR UPDATE`,
        { recordIds },
      );
    } else {
      recordsBefore = await this.buildIdsEventSnapshotQueryBuilder(recordIds)
        .forUpdate()
        .orderBy('id', 'ASC')
        .getMany<ObjectRecord>({ noFormatting: true });
    }

    const writtenRecordIds = (
      await this.writeComputedColumnPasses({
        computedColumnPasses,
        recordIds,
        shouldMaintainUpdatedAt: true,
      })
    ).map(mapById);

    if (writtenRecordIds.length === 0) {
      return [];
    }

    const writtenRecordIdSet = new Set(writtenRecordIds);
    const writtenRecordsBefore = recordsBefore.filter(({ id }) =>
      writtenRecordIdSet.has(id),
    );

    await this.recomputeRecordAccessGroupIdsAfterWrite({
      writtenRecordIds,
      isRecomputingWrittenRecords: true,
      recordsBefore: writtenRecordsBefore,
      updatedColumnNames: computedColumnNames,
    });

    if (!this.options.shouldSkipEventEmission) {
      this.emitMutationEvent({
        kind: 'update',
        recordsBefore: writtenRecordsBefore,
        recordsAfter: await this.buildIdsEventSnapshotQueryBuilder(
          writtenRecordIds,
        ).getMany<ObjectRecord>({ noFormatting: true }),
      });
    }

    return writtenRecordIds;
  }

  // RETURNING cannot see a query-time column, so it is read back
  private async readComputedColumns({
    records,
    columnNames,
  }: {
    records: ObjectRecord[];
    columnNames: string[];
  }): Promise<ObjectRecord[]> {
    const computedColumnNames =
      await this.getComputedColumnNamesToReadBack(columnNames);

    if (computedColumnNames.length === 0 || records.length === 0) {
      return records;
    }

    const computedFieldNames = computedColumnNames.map(
      (columnName) =>
        this.options.tableShape.columnShapeByColumnName[columnName].fieldName,
    );
    const computedRecords = await applyFindOptionsToQueryBuilder(
      this.createQueryBuilder(),
      {
        select: Object.fromEntries(
          ['id', ...computedColumnNames].map((columnName) => [
            columnName,
            true,
          ]),
        ),
        where: { id: In(records.map(({ id }) => id)) },
        withDeleted: true,
      },
    ).getMany<ObjectRecord>();
    const computedRecordById = new Map(
      computedRecords.map((computedRecord) => [
        computedRecord.id,
        computedRecord,
      ]),
    );

    return records.map((record) => {
      const computedRecord = computedRecordById.get(record.id);

      if (!isDefined(computedRecord)) {
        return record;
      }

      const computedValues = Object.fromEntries(
        computedFieldNames.map((fieldName) => [
          fieldName,
          computedRecord[fieldName],
        ]),
      );

      return { ...record, ...computedValues };
    });
  }

  private async runMutationOnStoredColumns({
    shouldWriteAtLeastOneRecord = false,
    ...args
  }: {
    selectQueryBuilder: WorkspaceSelectQueryBuilder;
    rowLevelPermissionsApplied: boolean;
    kind: MutationKind;
    columnsToReturn: string[];
    data?: Partial<ObjectRecord>;
    shouldWriteAtLeastOneRecord?: boolean;
  }): Promise<ObjectRecord[]> {
    if (!shouldWriteAtLeastOneRecord) {
      return this.runMutationOnFilter(args);
    }

    const readQueryBuilder = args.selectQueryBuilder.clone();
    const writtenRecords = await this.runMutationOnFilter(args);

    if (writtenRecords.length > 0) {
      return writtenRecords;
    }

    const alias = readQueryBuilder.alias;
    const readableRecord = await readQueryBuilder
      .select(`${alias}.id`, 'id')
      .getRawOne();

    if (isDefined(readableRecord)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.RECORD_NOT_EDITABLE,
        PermissionsExceptionCode.RECORD_NOT_EDITABLE,
      );
    }

    return writtenRecords;
  }

  private async runMutationOnFilter(args: {
    selectQueryBuilder: WorkspaceSelectQueryBuilder;
    rowLevelPermissionsApplied: boolean;
    kind: MutationKind;
    columnsToReturn: string[];
    data?: Partial<ObjectRecord>;
  }): Promise<ObjectRecord[]> {
    if (args.kind !== 'update') {
      return this.performMutation(args);
    }

    return this.runWithValidationRules({
      write: (repository, writtenRecordsValidator) =>
        repository.performMutation({
          ...args,
          selectQueryBuilder:
            repository === this
              ? args.selectQueryBuilder
              : args.selectQueryBuilder.clone(repository.options.executor),
          writtenRecordsValidator,
        }),
    });
  }

  private async performMutation({
    selectQueryBuilder,
    rowLevelPermissionsApplied,
    kind,
    columnsToReturn,
    data,
    writtenRecordsValidator,
  }: {
    selectQueryBuilder: WorkspaceSelectQueryBuilder;
    rowLevelPermissionsApplied: boolean;
    kind: MutationKind;
    columnsToReturn: string[];
    data?: Partial<ObjectRecord>;
    writtenRecordsValidator?: WrittenRecordsValidator;
  }): Promise<ObjectRecord[]> {
    await this.validateWriteIsPermitted({
      operationType: OPERATION_TYPE_BY_MUTATION_KIND[kind],
      columnsToReturn,
      updatedColumns: isDefined(data)
        ? Object.keys(this.formatWriteData(data)).filter(
            (column) => column !== 'id',
          )
        : [],
    });

    if (!rowLevelPermissionsApplied) {
      await this.applyRowLevelPermissionPredicates(
        selectQueryBuilder,
        OPERATION_TYPE_BY_MUTATION_KIND[kind],
      );
    }

    const { columnShapeByColumnName } = this.options.tableShape;
    const isWritingIconField =
      kind === 'update' &&
      isDefined(data) &&
      getWrittenIconFieldNames({ data, columnShapeByColumnName }).length > 0;

    const canSkipBeforeImage =
      this.options.shouldBypassPermissionChecks &&
      this.options.shouldSkipEventEmission &&
      !writtenRecordsValidator?.shouldReadRecordsBeforeWrite &&
      !isWritingIconField &&
      !(
        kind === 'update' &&
        isDefined(data) &&
        this.filesFieldSync.isUpdatingFilesField(
          data,
          this.options.flatObjectMetadata.id,
        )
      ) &&
      !(await this.options.internalContext.recordAccessGroupWrite.isRecordsBeforeWriteRequired(
        this.buildRecordAccessGroupWriteTarget(),
      ));

    const eventSelectQueryBuilder =
      this.buildEventSnapshotQueryBuilder(selectQueryBuilder);

    if (this.shouldLockRecordsBeforeWrite(writtenRecordsValidator)) {
      eventSelectQueryBuilder.forUpdate();
    }

    const recordsBefore = canSkipBeforeImage
      ? []
      : await eventSelectQueryBuilder.getMany<ObjectRecord>({
          noFormatting: true,
        });

    if (kind === 'update' && recordsBefore.length > QUERY_MAX_RECORDS) {
      throw new TwentyOrmException(
        `Cannot update more than ${QUERY_MAX_RECORDS} records at once`,
        TwentyOrmExceptionCode.TOO_MANY_RECORDS_TO_UPDATE,
        {
          userFriendlyMessage: msg`You can only update up to ${QUERY_MAX_RECORDS} records at once.`,
        },
      );
    }

    if (isWritingIconField && recordsBefore.length > 1) {
      throw new TwentyOrmException(
        `Cannot update multiple records with icon field at once`,
        TwentyOrmExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`You can only update one record with icon field at once.`,
        },
      );
    }

    let filesFieldFileIds = null;
    let dataToWrite = data;
    const formattedBefore =
      kind === 'update' && isDefined(data)
        ? this.formatResult<ObjectRecord[]>(recordsBefore)
        : [];

    if (kind === 'update' && isDefined(data)) {
      const filesFieldDiff =
        this.filesFieldSync.computeFilesFieldDiffBeforeUpdateOne(
          data,
          this.options.tableShape.nameSingular,
          formattedBefore,
        );

      if (isDefined(filesFieldDiff)) {
        const enriched = await this.filesFieldSync.enrichFilesFields({
          entities: formattedBefore.map(() => data),
          filesFieldDiffByEntityIndex: filesFieldDiff,
          workspaceId: this.options.internalContext.workspaceId,
          target: this.options.tableShape.nameSingular,
        });

        filesFieldFileIds = enriched.fileIds;
        dataToWrite = enriched.entities[0] as Partial<ObjectRecord>;
      }
    }

    let setColumns: Record<string, unknown> | undefined;

    if (kind === 'update' && isDefined(dataToWrite)) {
      const { id: _id, ...columns } = this.formatWriteData(
        mergeIconFieldValuesWithStoredRecord({
          data: dataToWrite,
          storedRecord: formattedBefore[0],
          columnShapeByColumnName,
        }),
      );

      setColumns = columns;
    }

    if (kind === 'update' && isDefined(setColumns)) {
      await this.validateRLSPredicatesForUpdatedRecords(
        recordsBefore.map((rawRecordBefore) => ({
          rawRecordBefore,
          setColumns,
        })),
      );
    }

    const planBeforeRecordDeleted =
      kind === 'delete'
        ? await this.options.internalContext.recordAccessGroupWrite.buildPlanBeforeRecordDeleted(
            {
              ...this.buildRecordAccessGroupWriteTarget(),
              recordIds: recordsBefore
                .map((recordBefore) => recordBefore.id)
                .filter(isNonEmptyString),
              recordsBefore,
              transactionScope: this.buildRecordPermissionTransactionScope(),
            },
          )
        : undefined;

    const mutationResult = await this.morphAndExecute({
      selectQueryBuilder,
      kind,
      columnsToReturn: getMutationEventColumnsToReturn({
        kind,
        columnsToReturn,
        tableShape: this.options.tableShape,
      }),
      updateValues: setColumns,
    });

    if (kind === 'delete') {
      await this.releaseRecordStock(mutationResult.generatedMaps.length);
    }

    const writtenRecordIds = mutationResult.generatedMaps
      .map((record) => record.id)
      .filter(isNonEmptyString);

    // Before validation, so a rule reading a formula computed on write checks its new value
    const writeTimeComputedRecords =
      kind === 'update' || kind === 'restore'
        ? await this.writeWriteTimeComputedColumns(writtenRecordIds)
        : [];

    if (kind === 'update' && isDefined(setColumns)) {
      await this.validateRLSPredicatesForWriteTimeComputedColumns({
        updates: recordsBefore.map((rawRecordBefore) => ({
          rawRecordBefore,
          setColumns,
        })),
        writeTimeComputedRecords,
      });
      await this.validateWrittenRecordsAreUpdatable(recordsBefore);
    }

    if (isDefined(writtenRecordsValidator)) {
      await writtenRecordsValidator.validate({
        writtenRecords: mutationResult.generatedMaps,
        recordsBeforeWrite: writtenRecordsValidator.shouldReadRecordsBeforeWrite
          ? this.formatResult<ObjectRecord[]>(recordsBefore)
          : [],
      });
    }

    await this.recomputeRecordAccessGroupIdsAfterWrite({
      writtenRecordIds,
      isRecomputingWrittenRecords: kind === 'update',
      recordsBefore,
      updatedColumnNames: isDefined(setColumns)
        ? [
            ...Object.keys(setColumns),
            ...this.getWriteTimeComputedColumnNames(),
          ]
        : undefined,
      planBeforeRecordDeleted,
    });

    if (isDefined(filesFieldFileIds)) {
      await this.filesFieldSync.updateFileEntityRecords(filesFieldFileIds);
    }

    // By id: a record the write moved out of its own filter is still read, with the formulas the write computed
    const recordsAfterWrite = await this.findRecordsAfterWrite({
      kind,
      writtenRecordIds,
    });

    const writtenRecordIdSet = new Set(writtenRecordIds);
    const isWrittenRecord = ({ id }: ObjectRecord) =>
      writtenRecordIdSet.has(id);
    const writtenRecordsBefore = recordsBefore.filter(isWrittenRecord);
    const writtenRecordsAfter = recordsAfterWrite?.filter(isWrittenRecord);

    const recordsAfter =
      kind === 'update' && isDefined(setColumns)
        ? mergeReturnedUpdateTimestamps(
            mergeRecordsWithUpdateValues(
              getUpdateEventRecords(
                writtenRecordsBefore,
                writtenRecordsAfter ?? [],
              ),
              setColumns,
            ),
            mutationResult.generatedMaps,
          )
        : writtenRecordsAfter;

    this.emitMutationEvent({
      kind,
      recordsBefore: writtenRecordsBefore,
      recordsAfter,
    });

    return this.mergeWriteTimeComputedValues({
      records: mutationResult.generatedMaps,
      writeTimeComputedRecords,
      columnNames: columnsToReturn,
    });
  }

  private async findRecordsAfterWrite({
    kind,
    writtenRecordIds,
  }: {
    kind: MutationKind;
    writtenRecordIds: string[];
  }): Promise<ObjectRecord[] | undefined> {
    if (kind === 'delete' || this.options.shouldSkipEventEmission) {
      return undefined;
    }

    if (writtenRecordIds.length === 0) {
      return [];
    }

    return this.buildIdsEventSnapshotQueryBuilder(
      writtenRecordIds,
    ).getMany<ObjectRecord>({ noFormatting: true });
  }

  private async morphAndExecute({
    selectQueryBuilder,
    kind,
    columnsToReturn,
    updateValues,
  }: {
    selectQueryBuilder: WorkspaceSelectQueryBuilder;
    kind: MutationKind;
    columnsToReturn: string[];
    updateValues?: MutationUpdateValues;
  }): Promise<{ generatedMaps: ObjectRecord[] }> {
    const mutationQueryBuilder =
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder,
        kind,
      );

    if (kind === 'update') {
      mutationQueryBuilder.set(updateValues ?? {});
    }

    return mutationQueryBuilder.returning(columnsToReturn).execute();
  }

  private buildEventSnapshotQueryBuilder(
    source: WorkspaceSelectQueryBuilder,
  ): WorkspaceSelectQueryBuilder {
    return this.buildBypassingEventSelectQueryBuilder(source.alias)
      .copyWhereFrom(source)
      .withDeleted();
  }

  async validateWriteIsPermitted({
    operationType,
    columnsToReturn,
    updatedColumns,
  }: {
    operationType: Exclude<ObjectRecordsOperationType, 'read'>;
    columnsToReturn: string[];
    updatedColumns: string[];
  }): Promise<void> {
    if (this.options.shouldBypassPermissionChecks) {
      return;
    }

    await this.options.internalContext.recordPermissions.assertCanRunOperationOrThrow(
      {
        principals: this.resolvePermissionsPrincipalsOrThrow(),
        objectMetadataId: this.options.flatObjectMetadata.id,
        operationType,
        selectedColumns: columnsToReturn,
        updatedColumns,
      },
    );
  }

  private async assertCreatedRecordsMatchRowLevelPermissionsOrThrow(
    records: ObjectRecord[],
  ): Promise<void> {
    if (this.options.shouldBypassPermissionChecks || records.length === 0) {
      return;
    }

    await this.options.internalContext.recordPermissions.assertCreatedRecordsMatchRowLevelPermissionsOrThrow(
      {
        principals: this.resolvePermissionsPrincipalsOrThrow(),
        objectMetadataId: this.options.flatObjectMetadata.id,
        records,
        transactionScope: this.buildRecordPermissionTransactionScope(),
      },
    );
  }

  private async findRecordsWithWriteTimeComputedColumns(
    recordIds: string[],
  ): Promise<ObjectRecord[]> {
    if (
      this.options.shouldBypassPermissionChecks ||
      this.getWriteTimeComputedColumnNames().length === 0 ||
      recordIds.length === 0
    ) {
      return [];
    }

    return this.buildIdsEventSnapshotQueryBuilder(
      recordIds,
    ).getMany<ObjectRecord>({ noFormatting: true });
  }

  // Row-level rules are first checked before the write, against the formula values its passes then changed
  private async validateRLSPredicatesForWriteTimeComputedColumns({
    updates,
    writeTimeComputedRecords,
  }: {
    updates: {
      rawRecordBefore: ObjectRecord;
      setColumns: Record<string, unknown>;
    }[];
    writeTimeComputedRecords: ObjectRecord[];
  }): Promise<void> {
    const computedRecordById = new Map(
      writeTimeComputedRecords.map((computedRecord) => [
        computedRecord.id,
        computedRecord,
      ]),
    );
    const changedUpdates = updates.flatMap(
      ({ rawRecordBefore, setColumns }) => {
        const computedRecord = computedRecordById.get(rawRecordBefore.id);

        if (!isDefined(computedRecord)) {
          return [];
        }

        const { id: _id, ...computedColumns } = computedRecord;

        return [
          {
            rawRecordBefore,
            setColumns: { ...setColumns, ...computedColumns },
          },
        ];
      },
    );

    if (changedUpdates.length === 0) {
      return;
    }

    await this.validateRLSPredicatesForUpdatedRecords(changedUpdates);
  }

  private async validateRLSPredicatesForUpdatedRecords(
    updates: {
      rawRecordBefore: ObjectRecord;
      setColumns: Record<string, unknown>;
    }[],
  ): Promise<void> {
    if (this.options.shouldBypassPermissionChecks) {
      return;
    }

    await this.options.internalContext.recordPermissions.assertUpdatesKeepRecordAccessOrThrow(
      {
        principals: this.resolvePermissionsPrincipalsOrThrow(),
        objectMetadataId: this.options.flatObjectMetadata.id,
        updates,
        formatRecords: (rawRecords) =>
          this.formatResult<ObjectRecord[]>(rawRecords),
        transactionScope: this.buildRecordPermissionTransactionScope(),
      },
    );
  }

  private async validateWrittenRecordsAreUpdatable(
    records: ObjectRecord[],
  ): Promise<void> {
    if (this.options.shouldBypassPermissionChecks || records.length === 0) {
      return;
    }

    await this.options.internalContext.recordPermissions.assertWrittenRecordsUpdatableOrThrow(
      {
        principals: this.resolvePermissionsPrincipalsOrThrow(),
        objectMetadataId: this.options.flatObjectMetadata.id,
        recordIds: records.map(({ id }) => String(id)),
        transactionScope: this.buildRecordPermissionTransactionScope(),
      },
    );
  }

  private async recomputeRecordAccessGroupIdsAfterWrite(args: {
    writtenRecordIds: string[];
    isRecomputingWrittenRecords: boolean;
    recordsBefore: ObjectRecord[];
    updatedColumnNames?: string[];
    planBeforeRecordDeleted?: RecordAccessGroupPlanBeforeRecordDeleted;
  }): Promise<void> {
    const { recordAccessGroupWrite, workspaceId } =
      this.options.internalContext;

    await recordAccessGroupWrite.persistPlan({
      workspaceId,
      steps: await recordAccessGroupWrite.recomputeAfterWrite({
        ...this.buildRecordAccessGroupWriteTarget(),
        ...args,
        transactionScope: this.buildRecordPermissionTransactionScope(),
      }),
    });
  }

  private buildRecordAccessGroupWriteTarget() {
    return {
      workspaceId: this.options.internalContext.workspaceId,
      objectMetadataId: this.options.flatObjectMetadata.id,
    };
  }

  private buildRecordPermissionTransactionScope(): RecordPermissionTransactionScope {
    return {
      workspaceId: this.options.internalContext.workspaceId,
      executeRawQuery: (sql, parameters = []) =>
        this.options.executor.execute({ text: sql, values: parameters }),
    };
  }

  private emitMutationEvent({
    kind,
    recordsBefore,
    recordsAfter,
  }: {
    kind: MutationKind;
    recordsBefore: ObjectRecord[];
    recordsAfter?: ObjectRecord[];
  }): void {
    if (this.options.shouldSkipEventEmission) {
      return;
    }

    const actions = MUTATION_EVENT_ACTIONS_BY_KIND[kind];

    const formattedBefore = this.formatEventRecords(recordsBefore);
    const formattedAfter = isDefined(recordsAfter)
      ? this.formatEventRecords(recordsAfter)
      : undefined;

    for (const action of actions) {
      const event = formatTwentyOrmEventToDatabaseBatchEvent({
        action,
        objectMetadataItem: this.options.flatObjectMetadata,
        flatFieldMetadataMaps:
          this.options.internalContext.flatFieldMetadataMaps,
        workspaceId: this.options.internalContext.workspaceId,
        recordsBefore: formattedBefore,
        recordsAfter: formattedAfter,
        authContext: this.options.authContext,
      });

      if (isDefined(event)) {
        this.options.internalContext.eventEmitterService.emitDatabaseBatchEvent(
          event,
        );
      }
    }
  }

  // Event snapshots read stored columns, where a computed column holds no meaningful value
  private formatEventRecords(records: ObjectRecord[]): ObjectRecord[] {
    const computedFieldNames = new Set(
      (this.options.tableShape.computedColumnShapes ?? []).map(
        ({ columnName }) =>
          this.options.tableShape.columnShapeByColumnName[columnName]
            ?.fieldName,
      ),
    );
    const formattedRecords = this.formatResult<ObjectRecord[]>(records);

    if (computedFieldNames.size === 0) {
      return formattedRecords;
    }

    return formattedRecords.map((record) => ({
      ...Object.fromEntries(
        Object.entries(record).filter(
          ([fieldName]) => !computedFieldNames.has(fieldName),
        ),
      ),
      id: record.id,
    }));
  }

  private async onBeforeExecute(
    queryBuilder: WorkspaceSelectQueryBuilder,
  ): Promise<void> {
    await this.applyRowLevelPermissionPredicates(queryBuilder);
    await this.validateQueryIsPermitted(queryBuilder);
    await this.makeRlsRuleFieldsUnreadable(queryBuilder);
  }

  private async makeRlsRuleFieldsUnreadable(
    queryBuilder: WorkspaceSelectQueryBuilder,
  ): Promise<void> {
    if (this.options.shouldBypassPermissionChecks) {
      return;
    }

    const aliases = [
      { alias: queryBuilder.alias, tableShape: this.options.tableShape },
      ...queryBuilder.getJoinAliases().map(({ name }) => ({
        alias: name,
        tableShape: queryBuilder.getJoinedTableShape(name),
      })),
    ];

    for (const { alias, tableShape } of aliases) {
      if (
        !isDefined(tableShape) ||
        !queryBuilder.markUnreadableColumnsApplied(alias)
      ) {
        continue;
      }

      const unreadableFieldsSQLConditions =
        await this.options.internalContext.recordFieldPermissions.buildUnreadableFieldsSQLConditions(
          {
            principals: this.resolvePermissionsPrincipalsOrThrow(),
            objectMetadataId: tableShape.objectMetadataId,
            tableAlias: alias,
          },
        );

      if (!isNonEmptyArray(unreadableFieldsSQLConditions)) {
        continue;
      }

      const flatObjectMetadata =
        this.options.flatObjectMetadataByObjectMetadataId(
          tableShape.objectMetadataId,
        );
      const columnEntries = Object.entries(
        getColumnNameToFieldMetadataIdMap(
          flatObjectMetadata,
          this.options.internalContext.flatFieldMetadataMaps,
        ),
      );
      const relationShapes = Object.values(tableShape.relationShapeByFieldName);

      for (const {
        fieldMetadataIds,
        sqlCondition,
        placeholderFieldMetadataIds,
      } of unreadableFieldsSQLConditions) {
        const unreadableColumnEntries = columnEntries.filter(
          ([, fieldMetadataId]) => fieldMetadataIds.includes(fieldMetadataId),
        );

        queryBuilder.makeColumnsUnreadableWhen({
          alias,
          columnNames: unreadableColumnEntries.map(
            ([columnName]) => columnName,
          ),
          condition: sqlCondition,
          placeholderColumnNames: unreadableColumnEntries
            .filter(([, fieldMetadataId]) =>
              placeholderFieldMetadataIds.includes(fieldMetadataId),
            )
            .map(([columnName]) => columnName),
        });
        queryBuilder.makeRelationsUnreadableWhen({
          alias,
          relationFieldNames: relationShapes
            .filter(({ fieldMetadataId }) =>
              fieldMetadataIds.includes(fieldMetadataId),
            )
            .map(({ fieldName }) => fieldName),
          condition: sqlCondition,
        });
      }
    }
  }

  private async validateQueryIsPermitted(
    queryBuilder: WorkspaceSelectQueryBuilder,
  ): Promise<void> {
    if (this.options.shouldBypassPermissionChecks) {
      return;
    }

    const columnNamesByAlias = queryBuilder.getReferencedColumnNamesByAlias();

    for (const [alias, columnNames] of Object.entries(columnNamesByAlias)) {
      const tableShape =
        alias === queryBuilder.alias
          ? this.options.tableShape
          : queryBuilder.getJoinedTableShape(alias);

      if (!isDefined(tableShape)) {
        continue;
      }

      const question = {
        principals: this.resolvePermissionsPrincipalsOrThrow(),
        objectMetadataId: tableShape.objectMetadataId,
      };

      // A disabled main alias has already thrown, and a disabled join reads as empty
      if (
        await this.options.internalContext.recordPermissions.isReadDisabled(
          question,
        )
      ) {
        continue;
      }

      await this.options.internalContext.recordPermissions.assertCanRunOperationOrThrow(
        {
          ...question,
          operationType: 'read',
          selectedColumns: columnNames,
        },
      );
    }
  }

  private async applyRowLevelPermissionPredicates(
    queryBuilder: WorkspaceSelectQueryBuilder,
    operationType: ObjectRecordsOperationType = 'read',
  ): Promise<void> {
    if (this.options.shouldBypassPermissionChecks) {
      return;
    }

    await this.applyRowLevelPermissionPredicateForAlias({
      queryBuilder,
      alias: queryBuilder.alias,
      flatObjectMetadata: this.options.flatObjectMetadata,
      operationType,
    });

    for (const joinAlias of queryBuilder.getJoinAliases()) {
      const joinedTableShape = queryBuilder.getJoinedTableShape(joinAlias.name);

      if (!isDefined(joinedTableShape)) {
        continue;
      }

      await this.applyRowLevelPermissionPredicateForAlias({
        queryBuilder,
        alias: joinAlias.name,
        flatObjectMetadata: this.options.flatObjectMetadataByObjectMetadataId(
          joinedTableShape.objectMetadataId,
        ),
        operationType: 'read',
      });
    }

    await this.applyComputedTableSourcePermissions(queryBuilder);
  }

  private async applyComputedTableSourcePermissions(
    queryBuilder: WorkspaceSelectQueryBuilder,
  ): Promise<void> {
    const principals = this.resolvePermissionsPrincipalsOrThrow();
    const { recordPermissions, recordFieldPermissions } =
      this.options.internalContext;

    for (const tableShape of queryBuilder.getTableShapesMissingComputedTableSourcePermissions()) {
      const permissions: ComputedTableSourcePermissions = {
        lookupAccessConditionByAlias: {},
        unreadableFieldConditions: [],
      };
      const parameters: ObjectLiteral = {};
      const sources = [
        {
          alias: COMPUTED_COLUMN_RECORD_ALIAS,
          objectMetadataId: tableShape.objectMetadataId,
        },
        ...(tableShape.computedLookupShapes ?? []).map(
          ({ alias, targetObjectMetadataId }) => ({
            alias,
            objectMetadataId: targetObjectMetadataId,
          }),
        ),
      ];

      const sourcePermissions = await Promise.all(
        sources.map(async ({ alias, objectMetadataId }) => {
          const [accessCondition, unreadableFieldsSQLConditions] =
            await Promise.all([
              alias === COMPUTED_COLUMN_RECORD_ALIAS
                ? true
                : recordPermissions.buildReadRecordsAccessSQLCondition({
                    principals,
                    objectMetadataId,
                    tableAlias: alias,
                  }),
              recordFieldPermissions.buildUnreadableFieldsSQLConditions({
                principals,
                objectMetadataId,
                tableAlias: alias,
              }),
            ]);

          return { alias, accessCondition, unreadableFieldsSQLConditions };
        }),
      );

      for (const {
        alias,
        accessCondition,
        unreadableFieldsSQLConditions,
      } of sourcePermissions) {
        if (accessCondition === false) {
          permissions.lookupAccessConditionByAlias[alias] = false;
          continue;
        }

        if (accessCondition !== true) {
          permissions.lookupAccessConditionByAlias[alias] = accessCondition.sql;
          Object.assign(parameters, accessCondition.parameters);
        }

        for (const {
          fieldMetadataIds,
          sqlCondition,
        } of unreadableFieldsSQLConditions) {
          permissions.unreadableFieldConditions.push({
            alias,
            fieldMetadataIds,
            condition: sqlCondition.sql,
          });
          Object.assign(parameters, sqlCondition.parameters);
        }
      }

      queryBuilder.setComputedTableSourcePermissions({
        objectMetadataId: tableShape.objectMetadataId,
        permissions,
        parameters,
      });
    }
  }

  private async applyRowLevelPermissionPredicateForAlias({
    queryBuilder,
    alias,
    flatObjectMetadata,
    operationType,
  }: {
    queryBuilder: WorkspaceSelectQueryBuilder;
    alias: string;
    flatObjectMetadata: FlatObjectMetadata;
    operationType: ObjectRecordsOperationType;
  }): Promise<void> {
    if (!queryBuilder.markRowLevelPermissionApplied(alias)) {
      return;
    }

    const condition = await this.buildPermissionsConditionForAlias({
      alias,
      isMainAlias: alias === queryBuilder.alias,
      flatObjectMetadata,
      operationType,
    });

    if (condition === true) {
      return;
    }

    if (condition === false) {
      this.denyAccessForAlias({
        queryBuilder,
        alias,
        flatObjectMetadata,
        operationType,
      });

      return;
    }

    this.addConditionForAlias({ queryBuilder, alias, ...condition });
  }

  private async buildPermissionsConditionForAlias({
    alias,
    isMainAlias,
    flatObjectMetadata,
    operationType,
  }: {
    alias: string;
    isMainAlias: boolean;
    flatObjectMetadata: FlatObjectMetadata;
    operationType: ObjectRecordsOperationType;
  }): Promise<SQLCondition | boolean> {
    if (isMainAlias) {
      await this.options.internalContext.recordPermissions.assertCanRunOperationOrThrow(
        {
          principals: this.resolvePermissionsPrincipalsOrThrow(),
          objectMetadataId: flatObjectMetadata.id,
          operationType,
          selectedColumns: [],
        },
      );
    }

    const { recordPermissions } = this.options.internalContext;
    const principals = this.resolvePermissionsPrincipalsOrThrow();

    if (operationType === 'read') {
      return recordPermissions.buildReadRecordsAccessSQLCondition({
        principals,
        objectMetadataId: flatObjectMetadata.id,
        tableAlias: alias,
      });
    }

    return recordPermissions.buildWriteRecordsAccessSQLCondition({
      principals,
      objectMetadataId: flatObjectMetadata.id,
      operationType,
      tableAlias: alias,
    });
  }

  async filterRecordIdsWithReadableRelation({
    recordIds,
    relationFieldName,
  }: {
    recordIds: string[];
    relationFieldName: string;
  }): Promise<string[]> {
    const relationFieldMetadataId =
      this.options.tableShape.relationShapeByFieldName[relationFieldName]
        ?.fieldMetadataId;

    if (!isDefined(relationFieldMetadataId)) {
      throw new TwentyOrmException(
        `Relation "${relationFieldName}" does not exist on "${this.options.tableShape.nameSingular}"`,
        TwentyOrmExceptionCode.UNKNOWN_RELATION,
      );
    }

    if (this.options.shouldBypassPermissionChecks || recordIds.length === 0) {
      return recordIds;
    }

    const alias = this.options.tableShape.nameSingular;
    const unreadableSQLConditions = (
      await this.options.internalContext.recordFieldPermissions.buildUnreadableFieldsSQLConditions(
        {
          principals: this.resolvePermissionsPrincipalsOrThrow(),
          objectMetadataId: this.options.flatObjectMetadata.id,
          tableAlias: alias,
        },
      )
    )
      .filter(({ fieldMetadataIds }) =>
        fieldMetadataIds.includes(relationFieldMetadataId),
      )
      .map(({ sqlCondition }) => sqlCondition);
    const readableCondition = renderReadableCondition(
      unreadableSQLConditions.map(({ sql }) => sql),
    );

    if (!isDefined(readableCondition)) {
      return recordIds;
    }

    const readableRelationRecords = await this.createQueryBuilder(alias)
      .setFindOptions({ select: { id: true } })
      .where(`${escapeIdentifier(alias)}."id" IN (:...recordIds)`, {
        recordIds,
      })
      .andWhere(
        readableCondition,
        Object.assign(
          {},
          ...unreadableSQLConditions.map(({ parameters }) => parameters),
        ),
      )
      .getMany<{ id: string }>();

    return readableRelationRecords.map(({ id }) => id);
  }

  async canReadSomeRecords(): Promise<boolean> {
    if (this.options.shouldBypassPermissionChecks) {
      return true;
    }

    return this.options.internalContext.recordPermissions.canAccessSomeRecords({
      operationType: 'read',
      principals: this.resolvePermissionsPrincipalsOrThrow(),
      objectMetadataId: this.options.flatObjectMetadata.id,
    });
  }

  // TODO(@charlesBochet): remove once reads redact the columns a role cannot read instead of throwing
  async findReadableColumnsSelect(): Promise<Record<string, true>> {
    const unreadableFieldMetadataIds = this.options.shouldBypassPermissionChecks
      ? new Set<string>()
      : await this.options.internalContext.recordFieldPermissions.findUnreadableFields(
          {
            principals: this.resolvePermissionsPrincipalsOrThrow(),
            objectMetadataId: this.options.flatObjectMetadata.id,
          },
        );

    return Object.fromEntries(
      Object.entries(
        getColumnNameToFieldMetadataIdMap(
          this.options.flatObjectMetadata,
          this.options.internalContext.flatFieldMetadataMaps,
        ),
      )
        .filter(
          ([columnName, fieldMetadataId]) =>
            !unreadableFieldMetadataIds.has(fieldMetadataId) &&
            !isDefined(
              this.options.tableShape.relationShapeByFieldName[columnName],
            ),
        )
        .map(([columnName]) => [columnName, true]),
    );
  }

  async isReadDisabled(): Promise<boolean> {
    if (this.options.shouldBypassPermissionChecks) {
      return false;
    }

    return this.options.internalContext.recordPermissions.isReadDisabled({
      principals: this.resolvePermissionsPrincipalsOrThrow(),
      objectMetadataId: this.options.flatObjectMetadata.id,
    });
  }

  private resolvePermissionsPrincipalsOrThrow(): PermissionsPrincipalsWithRolesContext {
    const { permissionsPrincipals } = this.options;

    if (!isDefined(permissionsPrincipals)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
      );
    }

    return permissionsPrincipals;
  }

  private getTableExpression(objectMetadataId: string): string {
    const tableShape =
      this.options.tableShapeByObjectMetadataId(objectMetadataId);

    return `${escapeIdentifier(tableShape.schemaName)}.${escapeIdentifier(
      tableShape.tableName,
    )}`;
  }

  private denyAccessForAlias({
    queryBuilder,
    alias,
    flatObjectMetadata,
    operationType,
  }: {
    queryBuilder: WorkspaceSelectQueryBuilder;
    alias: string;
    flatObjectMetadata: FlatObjectMetadata;
    operationType: ObjectRecordsOperationType;
  }): void {
    if (alias === queryBuilder.alias) {
      if (
        operationType === 'read' &&
        queryBuilder.areDeniedRecordsReadAsEmpty()
      ) {
        queryBuilder.addRowAccessCondition(ALWAYS_FALSE_CONDITION);

        return;
      }

      throw new PermissionsException(
        `${PermissionsExceptionMessage.PERMISSION_DENIED}: records of "${flatObjectMetadata.nameSingular}" are not ${operationType === 'read' ? 'readable' : 'writable'} through the API`,
        PermissionsExceptionCode.PERMISSION_DENIED,
      );
    }

    queryBuilder.addJoinCondition(alias, ALWAYS_FALSE_CONDITION);
  }

  private addConditionForAlias({
    queryBuilder,
    alias,
    sql,
    parameters,
  }: {
    queryBuilder: WorkspaceSelectQueryBuilder;
    alias: string;
    sql: string;
    parameters: ObjectLiteral;
  }): void {
    if (alias === queryBuilder.alias) {
      queryBuilder.addRowAccessCondition(sql, parameters);

      return;
    }

    queryBuilder.addJoinCondition(alias, sql);
    queryBuilder.setParameters(parameters);
  }
}
