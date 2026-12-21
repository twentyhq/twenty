import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { ObjectRecord } from 'twenty-shared/types';
import { isDefined, isEmptyObject, isNonEmptyArray } from 'twenty-shared/utils';
import { Brackets, In, InsertResult, ObjectLiteral } from 'typeorm';

import { ID_ONLY_SELECTED_FIELDS } from 'src/engine/api/common/constants/id-only-selected-fields.constant';
import { CommonRecordQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-record-query-runner.service';
import { getRecordQueryBatchKind } from 'src/engine/api/common/common-query-runners/metrics/get-record-query-batch-kind.util';
import { type ConflictingFieldGroup } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/conflicting-field-group.type';
import { PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { buildWhereConditions } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/build-where-conditions.util';
import { categorizeRecords } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/categorize-records.util';
import { getConflictingFields } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/get-conflicting-fields.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { computeMaxFieldCountPerRecord } from 'src/engine/api/common/common-query-runners/utils/compute-max-field-count-per-record.util';
import { CommonBaseQueryRunnerContext } from 'src/engine/api/common/types/common-base-query-runner-context.type';
import { type CommonQueryRunResult } from 'src/engine/api/common/types/common-query-result.type';
import { CommonExtendedQueryRunnerContext } from 'src/engine/api/common/types/common-extended-query-runner-context.type';
import {
  CommonExtendedInput,
  CommonInput,
  CommonQueryNames,
  CreateManyQueryArgs,
} from 'src/engine/api/common/types/common-query-args.type';
import { CommonSelectedFieldsResult } from 'src/engine/api/common/types/common-selected-fields-result.type';
import { buildColumnsToReturn } from 'src/engine/api/common/utils/build-columns-to-return';
import { buildColumnsToSelect } from 'src/engine/api/common/utils/build-columns-to-select';
import { assertIsValidUuid } from 'src/engine/api/graphql/workspace-query-runner/utils/assert-is-valid-uuid.util';
import { getAllSelectableColumnNames } from 'src/engine/api/utils/get-all-selectable-column-names.util';
import { buildRecordLabelMatchCondition } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/build-record-label-match-condition.util';
import { getRecordLabelToMatch } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/get-record-label-to-match.util';
import { matchRecordsToInsertByLabel } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/match-records-to-insert-by-label.util';
import { preserveExistingRecordsMatchedWithoutId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/preserve-existing-records-matched-without-id.util';
import { RecordPositionService } from 'src/engine/core-modules/record-position/services/record-position.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { assertMutationNotOnRemoteObject } from 'src/engine/metadata-modules/object-metadata/utils/assert-mutation-not-on-remote-object.util';
import { RecordSharingWriteService } from 'src/engine/permissions/record-share/services/record-sharing-write.service';
import { type ShareWithInput } from 'src/engine/permissions/record-share/types/share-with-input.type';
import { isRecordSharingEnabled } from 'src/engine/permissions/record-share/utils/is-record-sharing-enabled.util';
import { resolveCreatedRecordSharingOrThrow } from 'src/engine/permissions/record-share/utils/resolve-created-record-sharing-or-throw.util';
import { WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { containsNestedRelationCreate } from 'src/engine/twenty-orm/utils/contains-nested-relation-create.util';
import { getNestedRelationFieldNames } from 'src/engine/twenty-orm/utils/get-nested-relation-field-names.util';

const MAX_NESTED_RELATION_CREATE_DEPTH = 5;

@Injectable()
export class CommonCreateManyQueryRunnerService extends CommonRecordQueryRunnerService<
  CreateManyQueryArgs,
  ObjectRecord[]
> {
  protected readonly operationName = CommonQueryNames.CREATE_MANY;

  constructor(
    private readonly recordPositionService: RecordPositionService,
    private readonly recordSharingWriteService: RecordSharingWriteService,
  ) {
    super();
  }

  async run(
    args: CommonExtendedInput<CreateManyQueryArgs>,
    queryRunnerContext: CommonExtendedQueryRunnerContext,
  ): Promise<CommonQueryRunResult<ObjectRecord[]>> {
    if (isNonEmptyArray(args.shareWith)) {
      await this.recordSharingWriteService.assertShareWithOrThrow({
        authContext: queryRunnerContext.authContext,
        shareWith: args.shareWith,
      });
    }

    if (
      !isDefined(queryRunnerContext.transactionScope) &&
      (isDefined(
        resolveCreatedRecordSharingOrThrow({
          isRecordSharingEnabled: isRecordSharingEnabled(queryRunnerContext),
          shareWith: args.shareWith,
        }),
      ) ||
        containsNestedRelationCreate(
          args.data,
          getNestedRelationFieldNames({
            flatObjectMetadata: queryRunnerContext.flatObjectMetadata,
            flatFieldMetadataMaps: queryRunnerContext.flatFieldMetadataMaps,
          }),
        ))
    ) {
      return this.workspaceOrmManager.runInWorkspaceTransaction(
        (transactionScope) =>
          this.run(args, {
            ...queryRunnerContext,
            transactionScope,
            repository: transactionScope.getRepository(
              queryRunnerContext.flatObjectMetadata.nameSingular,
            ),
          }),
      );
    }

    if (args.data.length > QUERY_MAX_RECORDS) {
      throw new CommonQueryRunnerException(
        `Maximum number of records to upsert is ${QUERY_MAX_RECORDS}.`,
        CommonQueryRunnerExceptionCode.TOO_MANY_RECORDS_TO_UPDATE,
        {
          userFriendlyMessage: msg`Maximum number of records to upsert is ${QUERY_MAX_RECORDS}.`,
        },
      );
    }

    const {
      repository,
      authContext,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
      measureQueryPhase,
    } = queryRunnerContext;

    if (!isDefined(flatIndexMaps)) {
      throw new CommonQueryRunnerException(
        `Missing flatIndexMaps in queryRunnerContext`,
        CommonQueryRunnerExceptionCode.MISSING_FLAT_INDEX_MAPS,
        { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
      );
    }

    const kind = getRecordQueryBatchKind(args.data.length);

    const objectRecords = await measureQueryPhase({
      phase: args.upsert ? 'upsert' : 'insert',
      kind,
      run: () =>
        this.insertOrUpsertRecords({
          repository,
          flatObjectMetadata,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
          flatIndexMaps,
          args,
          workspaceId: authContext.workspace.id,
          queryRunnerContext,
        }),
    });

    const upsertedRecords = await measureQueryPhase({
      phase: 'readback',
      kind,
      run: () =>
        this.fetchUpsertedRecords({
          objectRecords,
          flatObjectMetadata,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
          repository,
          selectedFieldsResult: args.selectedFieldsResult,
        }),
    });

    const relationAggregatedValues = isEmptyObject(
      args.selectedFieldsResult.relations,
    )
      ? {}
      : await measureQueryPhase({
          phase: 'relations',
          kind,
          run: () =>
            this.processNestedRelations({
              records: upsertedRecords,
              selection: args.selectedFieldsResult,
              queryRunnerContext,
              limit: QUERY_MAX_RECORDS,
              repository,
            }),
        });

    return { result: upsertedRecords, relationAggregatedValues };
  }

  async computeArgs(
    args: CommonInput<CreateManyQueryArgs>,
    queryRunnerContext: CommonBaseQueryRunnerContext,
  ): Promise<CommonInput<CreateManyQueryArgs>> {
    const {
      authContext,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
    } = queryRunnerContext;

    return {
      ...args,
      data: await this.dataArgProcessor.process({
        partialRecordInputs: args.data,
        authContext,
        flatObjectMetadata,
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        shouldBackfillPositionIfUndefined: !args.upsert,
      }),
    };
  }

  async validate(
    args: CommonInput<CreateManyQueryArgs>,
    queryRunnerContext: CommonBaseQueryRunnerContext,
  ): Promise<void> {
    const { flatObjectMetadata } = queryRunnerContext;

    assertMutationNotOnRemoteObject(flatObjectMetadata);

    args.data.forEach((record) => {
      if (record?.id) {
        assertIsValidUuid(record.id);
      }
    });
  }

  private async insertOrUpsertRecords({
    repository,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatIndexMaps,
    args,
    workspaceId,
    queryRunnerContext,
  }: {
    repository: WorkspaceRepository<ObjectLiteral>;
    flatObjectMetadata: FlatObjectMetadata;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    flatIndexMaps: FlatEntityMaps<FlatIndexMetadata>;
    args: CommonExtendedInput<CreateManyQueryArgs>;
    workspaceId: string;
    queryRunnerContext: CommonExtendedQueryRunnerContext;
  }): Promise<InsertResult> {
    const { selectedFieldsResult } = args;

    if (!args.upsert) {
      const selectedColumns = buildColumnsToReturn({
        selection: selectedFieldsResult,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      });

      const writeRepository = this.getWriteRepository(queryRunnerContext);

      const insertResult = await writeRepository.runInsert({
        records: await this.resolveNestedRelationsForCreate({
          records: args.data,
          shareWith: args.shareWith,
          queryRunnerContext,
          writeRepository,
        }),
        columnsToReturn: selectedColumns,
      });

      await this.insertRecordShares({
        insertResult,
        shareWith: args.shareWith,
        queryRunnerContext,
      });

      return insertResult;
    }

    return this.performUpsertOperation({
      repository,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
      args,
      selectedFieldsResult,
      workspaceId,
      queryRunnerContext,
    });
  }

  private async performUpsertOperation({
    repository,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatIndexMaps,
    args,
    selectedFieldsResult,
    workspaceId,
    queryRunnerContext,
  }: {
    repository: WorkspaceRepository<ObjectLiteral>;
    flatObjectMetadata: FlatObjectMetadata;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    flatIndexMaps: FlatEntityMaps<FlatIndexMetadata>;
    args: CreateManyQueryArgs;
    selectedFieldsResult: CommonSelectedFieldsResult;
    workspaceId: string;
    queryRunnerContext: CommonExtendedQueryRunnerContext;
  }): Promise<InsertResult> {
    const conflictingFieldGroups = getConflictingFields(
      flatObjectMetadata,
      flatFieldMetadataMaps,
      flatIndexMaps,
    );
    const existingRecords = await this.findExistingRecords({
      repository,
      permissionsPrincipals: queryRunnerContext.permissionsPrincipals,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      args,
      conflictingFieldGroups,
    });

    const categorizedRecords = categorizeRecords(
      args.data,
      conflictingFieldGroups,
      existingRecords,
    );

    const {
      recordsToInsert,
      recordsMatchedByLabel,
      existingRecordsWithSameLabel,
    } = await this.matchRecordsToInsertByLabel({
      repository,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      recordsToInsert: categorizedRecords.recordsToInsert,
      conflictingFieldGroups,
      queryRunnerContext,
    });

    const { existingRecordsPreservationOnUpsert } = queryRunnerContext;
    const existingRecordIdsMatchedByLabel = recordsMatchedByLabel.map(
      ({ id }) => id,
    );

    const { recordsToUpdate, preservedExistingRecords } =
      preserveExistingRecordsMatchedWithoutId({
        matchedRecords: [
          ...categorizedRecords.recordsToUpdate,
          ...recordsMatchedByLabel,
        ],
        existingRecords: [...existingRecords, ...existingRecordsWithSameLabel],
        existingRecordIdsMatchedWithoutId: [
          ...(existingRecordsPreservationOnUpsert?.scope ===
          'MATCHED_WITHOUT_ID'
            ? categorizedRecords.existingRecordIdsMatchedWithoutId
            : []),
          ...(isDefined(existingRecordsPreservationOnUpsert)
            ? existingRecordIdsMatchedByLabel
            : []),
        ],
      });

    existingRecordsPreservationOnUpsert?.preservedExistingRecords.push(
      ...preservedExistingRecords,
    );

    const recordsToInsertWithPosition = await this.backfillPositionForInserts({
      recordsToInsert,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      workspaceId,
    });

    const result: InsertResult = {
      identifiers: [],
      generatedMaps: [],
      raw: [],
    };

    const columnsToReturn = buildColumnsToReturn({
      selection: selectedFieldsResult,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    if (recordsToUpdate.length > 0) {
      await this.processRecordsToUpdate({
        partialRecordsToUpdate: recordsToUpdate,
        flatObjectMetadata,
        flatFieldMetadataMaps,
        result,
        columnsToReturn,
        shareWith: args.shareWith,
        queryRunnerContext,
      });
    }

    await this.processRecordsToInsert({
      recordsToInsert: recordsToInsertWithPosition,
      result,
      columnsToReturn,
      shareWith: args.shareWith,
      queryRunnerContext,
    });

    return result;
  }

  private async backfillPositionForInserts({
    recordsToInsert,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    workspaceId,
  }: {
    recordsToInsert: Partial<ObjectRecord>[];
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    workspaceId: string;
  }): Promise<Partial<ObjectRecord>[]> {
    if (recordsToInsert.length === 0) {
      return recordsToInsert;
    }

    const { fieldIdByName } = buildFieldMapsFromFlatObjectMetadata(
      flatFieldMetadataMaps,
      flatObjectMetadata,
    );

    return this.recordPositionService.overridePositionOnRecords({
      partialRecordInputs: recordsToInsert,
      workspaceId,
      objectMetadata: {
        isCustom: flatObjectMetadata.isCustom ?? false,
        nameSingular: flatObjectMetadata.nameSingular,
        fieldIdByName,
      },
      shouldBackfillPositionIfUndefined: true,
    });
  }

  private async matchRecordsToInsertByLabel({
    repository,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    recordsToInsert,
    conflictingFieldGroups,
    queryRunnerContext,
  }: {
    repository: WorkspaceRepository<ObjectLiteral>;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    recordsToInsert: Partial<ObjectRecord>[];
    conflictingFieldGroups: ConflictingFieldGroup[];
    queryRunnerContext: CommonExtendedQueryRunnerContext;
  }): Promise<{
    recordsToInsert: Partial<ObjectRecord>[];
    recordsMatchedByLabel: PartialObjectRecordWithId[];
    existingRecordsWithSameLabel: PartialObjectRecordWithId[];
  }> {
    const { labelMatchOnUpsert, permissionsPrincipals } = queryRunnerContext;

    if (!isDefined(labelMatchOnUpsert)) {
      return {
        recordsToInsert,
        recordsMatchedByLabel: [],
        existingRecordsWithSameLabel: [],
      };
    }

    const { labelFieldName, searchVectorFieldName } = labelMatchOnUpsert;

    const existingRecordsWithSameLabel =
      await this.findLiveRecordsWithSameLabel({
        repository,
        permissionsPrincipals,
        flatObjectMetadata,
        flatFieldMetadataMaps,
        recordsToInsert,
        labelFieldName,
        searchVectorFieldName,
        conflictingFieldGroups,
      });

    const { ambiguousLabels, repeatedLabels, ...matchedByLabel } =
      matchRecordsToInsertByLabel({
        recordsToInsert,
        labelFieldName,
        conflictingFieldGroups,
        existingRecordsWithSameLabel,
      });

    labelMatchOnUpsert.ambiguousLabels.push(...ambiguousLabels);
    labelMatchOnUpsert.repeatedLabels.push(...repeatedLabels);

    return { ...matchedByLabel, existingRecordsWithSameLabel };
  }

  private async findLiveRecordsWithSameLabel({
    repository,
    permissionsPrincipals,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    recordsToInsert,
    labelFieldName,
    searchVectorFieldName,
    conflictingFieldGroups,
  }: {
    repository: WorkspaceRepository<ObjectLiteral>;
    permissionsPrincipals: CommonExtendedQueryRunnerContext['permissionsPrincipals'];
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    recordsToInsert: Partial<ObjectRecord>[];
    labelFieldName: string;
    searchVectorFieldName: string | undefined;
    conflictingFieldGroups: ConflictingFieldGroup[];
  }): Promise<PartialObjectRecordWithId[]> {
    const labelsToMatch = [
      ...new Set(
        recordsToInsert
          .map((record) =>
            getRecordLabelToMatch({
              record,
              labelFieldName,
              conflictingFieldGroups,
            }),
          )
          .filter(isDefined),
      ),
    ];

    if (labelsToMatch.length === 0) {
      return [];
    }

    const unreadableFieldMetadataIds =
      await this.recordFieldPermissionsReadService.findUnreadableFields({
        principals: permissionsPrincipals,
        objectMetadataId: flatObjectMetadata.id,
      });

    const { condition, parameters } = buildRecordLabelMatchCondition({
      objectAlias: flatObjectMetadata.nameSingular,
      labelFieldName,
      searchVectorFieldName,
      labelsToMatch,
    });

    return (await repository
      .createQueryBuilder(flatObjectMetadata.nameSingular)
      .andWhere(condition, parameters)
      .setFindOptions({
        select: getAllSelectableColumnNames({
          unreadableFieldMetadataIds,
          objectMetadata: {
            objectMetadataMapItem: flatObjectMetadata,
            flatFieldMetadataMaps,
          },
        }),
      })
      .getMany()) as PartialObjectRecordWithId[];
  }

  private async findExistingRecords({
    repository,
    permissionsPrincipals,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    args,
    conflictingFieldGroups,
  }: {
    repository: WorkspaceRepository<ObjectLiteral>;
    permissionsPrincipals: CommonExtendedQueryRunnerContext['permissionsPrincipals'];
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    args: CreateManyQueryArgs;
    conflictingFieldGroups: ConflictingFieldGroup[];
  }): Promise<PartialObjectRecordWithId[]> {
    const queryBuilder = repository.createQueryBuilder(
      flatObjectMetadata.nameSingular,
    );

    const whereConditions = buildWhereConditions(
      args.data,
      conflictingFieldGroups,
    );

    if (whereConditions.length === 0) {
      return [];
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        whereConditions.forEach((condition, index) => {
          if (index === 0) {
            qb.where(condition);
          } else {
            qb.orWhere(condition);
          }
        });
      }),
    );

    const unreadableFieldMetadataIds =
      await this.recordFieldPermissionsReadService.findUnreadableFields({
        principals: permissionsPrincipals,
        objectMetadataId: flatObjectMetadata.id,
      });

    const selectOptions = getAllSelectableColumnNames({
      unreadableFieldMetadataIds,
      objectMetadata: {
        objectMetadataMapItem: flatObjectMetadata,
        flatFieldMetadataMaps,
      },
    });

    return (await queryBuilder
      .withDeleted()
      .setFindOptions({
        select: selectOptions,
      })
      .getMany()) as PartialObjectRecordWithId[];
  }

  private async processRecordsToUpdate({
    partialRecordsToUpdate,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    result,
    columnsToReturn,
    shareWith,
    queryRunnerContext,
  }: {
    partialRecordsToUpdate: PartialObjectRecordWithId[];
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    result: InsertResult;
    columnsToReturn: string[];
    shareWith?: ShareWithInput[];
    queryRunnerContext: CommonExtendedQueryRunnerContext;
  }): Promise<void> {
    const updateInputs = partialRecordsToUpdate
      .map((record) =>
        this.getRecordWithoutCreatedBy(
          record,
          flatObjectMetadata,
          flatFieldMetadataMaps,
        ),
      )
      .map((record) => ({
        id: record.id,
        data: { ...record, deletedAt: null },
      }));

    const writeRepository = this.getWriteRepository(queryRunnerContext);
    const resolvedData = await this.resolveNestedRelationsForCreate({
      records: updateInputs.map((input) => input.data),
      shareWith,
      queryRunnerContext,
      writeRepository,
    });

    const savedRecords = await writeRepository.runBatchUpdate({
      inputs: updateInputs.map((input, index) => ({
        id: input.id,
        data: resolvedData[index],
      })),
      columnsToReturn,
    });

    result.identifiers.push(
      ...savedRecords.generatedMaps.map((record) => ({ id: record.id })),
    );
    result.generatedMaps.push(
      ...savedRecords.generatedMaps.map((record) => ({ id: record.id })),
    );
  }

  private async processRecordsToInsert({
    recordsToInsert,
    result,
    columnsToReturn,
    shareWith,
    queryRunnerContext,
  }: {
    recordsToInsert: Partial<ObjectRecord>[];
    result: InsertResult;
    columnsToReturn: string[];
    shareWith?: ShareWithInput[];
    queryRunnerContext: CommonExtendedQueryRunnerContext;
  }): Promise<void> {
    if (recordsToInsert.length === 0) {
      return;
    }

    const writeRepository = this.getWriteRepository(queryRunnerContext);

    const insertResult = await writeRepository.runInsert({
      records: await this.resolveNestedRelationsForCreate({
        records: recordsToInsert,
        shareWith,
        queryRunnerContext,
        writeRepository,
      }),
      columnsToReturn,
    });

    await this.insertRecordShares({
      insertResult,
      shareWith,
      queryRunnerContext,
    });

    result.identifiers.push(...insertResult.identifiers);
    result.generatedMaps.push(...insertResult.generatedMaps);
    result.raw.push(...insertResult.raw);
  }

  private async insertRecordShares({
    insertResult,
    shareWith,
    queryRunnerContext,
  }: {
    insertResult: InsertResult;
    shareWith?: ShareWithInput[];
    queryRunnerContext: CommonExtendedQueryRunnerContext;
  }): Promise<void> {
    const { authContext, flatObjectMetadata, transactionScope } =
      queryRunnerContext;
    const createdRecordSharing = resolveCreatedRecordSharingOrThrow({
      isRecordSharingEnabled: isRecordSharingEnabled(queryRunnerContext),
      shareWith,
    });

    if (!isDefined(createdRecordSharing)) {
      return;
    }

    if (!isDefined(transactionScope)) {
      throw new CommonQueryRunnerException(
        'Record shares of created records must be written in their transaction',
        CommonQueryRunnerExceptionCode.INTERNAL_SERVER_ERROR,
        { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
      );
    }

    await this.recordSharingWriteService.insertRecordSharesForCreatedRecords({
      authContext,
      objectMetadataId: flatObjectMetadata.id,
      recordIds: insertResult.generatedMaps.map((record) => record.id),
      createdRecordSharing,
      transactionScope,
    });
  }

  private resolveNestedRelationsForCreate({
    records,
    shareWith,
    queryRunnerContext,
    writeRepository,
  }: {
    records: Partial<ObjectRecord>[];
    shareWith?: ShareWithInput[];
    queryRunnerContext: CommonExtendedQueryRunnerContext;
    writeRepository: WorkspaceRepository;
  }): Promise<Partial<ObjectRecord>[]> {
    const nestedCreateRecordsCounter =
      (queryRunnerContext.nestedCreateRecordsCounter ??= { count: 0 });

    return this.resolveNestedRelations({
      records,
      queryRunnerContext,
      writeRepository,
      createRecords: async ({
        targetObjectMetadata,
        records: targetRecords,
      }) => {
        nestedCreateRecordsCounter.count += targetRecords.length;

        if (nestedCreateRecordsCounter.count > QUERY_MAX_RECORDS) {
          throw new CommonQueryRunnerException(
            `Maximum number of nested records to create is ${QUERY_MAX_RECORDS}.`,
            CommonQueryRunnerExceptionCode.TOO_MANY_RECORDS_TO_UPDATE,
            {
              userFriendlyMessage: msg`Maximum number of nested records to create is ${QUERY_MAX_RECORDS}.`,
            },
          );
        }

        const nestedOperationDepth =
          (queryRunnerContext.nestedOperationDepth ?? 0) + 1;

        if (nestedOperationDepth > MAX_NESTED_RELATION_CREATE_DEPTH) {
          throw new CommonQueryRunnerException(
            `Nested relation create depth cannot exceed ${MAX_NESTED_RELATION_CREATE_DEPTH}`,
            CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
            { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
          );
        }

        const { results } = await this.execute(
          {
            data: targetRecords,
            shareWith,
            selectedFields: ID_ONLY_SELECTED_FIELDS,
          },
          {
            ...queryRunnerContext,
            flatObjectMetadata: targetObjectMetadata,
            nestedCreateRecordsCounter,
            nestedOperationDepth,
          },
        );

        return results;
      },
    });
  }

  private async fetchUpsertedRecords({
    objectRecords,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    repository,
    selectedFieldsResult,
  }: {
    objectRecords: InsertResult;
    flatObjectMetadata: FlatObjectMetadata;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    repository: WorkspaceRepository<ObjectLiteral>;
    selectedFieldsResult: CommonSelectedFieldsResult;
  }): Promise<ObjectRecord[]> {
    const queryBuilder = repository.createQueryBuilder(
      flatObjectMetadata.nameSingular,
    );

    const columnsToSelect = buildColumnsToSelect({
      selection: selectedFieldsResult,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    const orderedIds = objectRecords.generatedMaps.map((record) => record.id);

    const upsertedRecords = await queryBuilder
      .setFindOptions({
        select: columnsToSelect,
      })
      .where({
        id: In(orderedIds),
      })
      .withDeleted()
      .take(QUERY_MAX_RECORDS)
      .getMany();

    const orderIndex = new Map(orderedIds.map((id, index) => [id, index]));

    upsertedRecords.sort(
      (a, b) => (orderIndex.get(a.id) ?? 0) - (orderIndex.get(b.id) ?? 0),
    );

    return upsertedRecords as ObjectRecord[];
  }

  private getRecordWithoutCreatedBy(
    record: PartialObjectRecordWithId,
    flatObjectMetadata: FlatObjectMetadata,
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>,
  ): Omit<PartialObjectRecordWithId, 'createdBy'> {
    let recordWithoutCreatedByUpdate = record;

    const { fieldIdByName } = buildFieldMapsFromFlatObjectMetadata(
      flatFieldMetadataMaps,
      flatObjectMetadata,
    );

    const createdByFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldIdByName['createdBy'],
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(createdByFieldMetadata)) {
      throw new CommonQueryRunnerException(
        `Missing createdBy field metadata for object ${flatObjectMetadata.nameSingular}`,
        CommonQueryRunnerExceptionCode.MISSING_SYSTEM_FIELD,
        { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
      );
    }

    if ('createdBy' in record && createdByFieldMetadata.isSystem === true) {
      const { createdBy: _createdBy, ...recordWithoutCreatedBy } = record;

      recordWithoutCreatedByUpdate = recordWithoutCreatedBy;
    }

    return recordWithoutCreatedByUpdate;
  }

  protected override computeQueryComplexityV2(
    selectedFieldsResult: CommonSelectedFieldsResult,
    args: CommonExtendedInput<CreateManyQueryArgs>,
    queryRunnerContext: CommonBaseQueryRunnerContext,
  ): number {
    const {
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = queryRunnerContext;

    return (
      args.data.length *
      computeMaxFieldCountPerRecord({
        selection: selectedFieldsResult,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        recordLimitPerOneToManyRelation: args.upsert ? QUERY_MAX_RECORDS : 0,
      })
    );
  }
}
