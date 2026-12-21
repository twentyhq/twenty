import { Injectable } from '@nestjs/common';

import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Brackets } from 'typeorm';

import { DataArgProcessorService } from 'src/engine/api/common/common-args-processors/data-arg-processor/data-arg-processor.service';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { type ConflictingFieldGroup } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/conflicting-field-group.type';
import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { buildWhereConditions } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/build-where-conditions.util';
import { getConflictingFields } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/get-conflicting-fields.util';
import { getAllSelectableColumnNames } from 'src/engine/api/utils/get-all-selectable-column-names.util';
import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type LabelMatchOnUpsert } from 'src/engine/core-modules/record-crud/types/label-match-on-upsert.type';
import { buildLabelMatchOnUpsert } from 'src/engine/core-modules/record-crud/utils/build-label-match-on-upsert.util';
import { buildRecordLabelMatchConditions } from 'src/engine/core-modules/record-crud/utils/build-record-label-match-condition.util';
import { getRecordLabelToMatch } from 'src/engine/core-modules/record-crud/utils/get-record-label-to-match.util';
import { splitRecordsToUpsert } from 'src/engine/core-modules/record-crud/utils/split-records-to-upsert.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

type UpsertManyRecordsSplitContext = {
  authContext: WorkspaceAuthContext;
  flatObjectMetadata: FlatObjectMetadata;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  flatIndexMaps: FlatEntityMaps<FlatIndexMetadata> | undefined;
  unreadableFieldMetadataIds: ReadonlySet<string>;
};

type ExistingRecordsLookupContext = Pick<
  UpsertManyRecordsSplitContext,
  | 'authContext'
  | 'flatObjectMetadata'
  | 'flatFieldMetadataMaps'
  | 'unreadableFieldMetadataIds'
>;

@Injectable()
export class UpsertManyRecordsSplitService {
  constructor(
    private readonly dataArgProcessorService: DataArgProcessorService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async split({
    records,
    shouldPreserveExistingRecords,
    shouldMatchByName,
    shouldUpdateRecordsMatchedByName,
    context,
  }: {
    records: Partial<ObjectRecord>[];
    shouldPreserveExistingRecords: boolean;
    shouldMatchByName: boolean;
    shouldUpdateRecordsMatchedByName: boolean;
    context: UpsertManyRecordsSplitContext;
  }) {
    const {
      authContext,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
    } = context;

    if (!shouldPreserveExistingRecords && !shouldMatchByName) {
      return undefined;
    }

    if (!isDefined(flatIndexMaps)) {
      throw new CommonQueryRunnerException(
        'Missing flatIndexMaps to split the records to upsert',
        CommonQueryRunnerExceptionCode.MISSING_FLAT_INDEX_MAPS,
        { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
      );
    }

    const processedRecords = await this.dataArgProcessorService.process({
      partialRecordInputs: records,
      authContext,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      shouldBackfillPositionIfUndefined: false,
    });

    const conflictingFieldGroups = getConflictingFields(
      flatObjectMetadata,
      flatFieldMetadataMaps,
      flatIndexMaps,
    );

    const labelMatchOnUpsert = shouldMatchByName
      ? await this.getLabelMatchOnUpsert(context)
      : undefined;

    const [existingRecordsMatchedByUniqueField, existingRecordsWithSameLabel] =
      await Promise.all([
        shouldPreserveExistingRecords
          ? this.findRecordsMatchedByUniqueField({
              processedRecords,
              conflictingFieldGroups,
              context,
            })
          : [],
        isDefined(labelMatchOnUpsert)
          ? this.findLiveRecordsWithSameLabel({
              processedRecords,
              conflictingFieldGroups,
              labelMatchOnUpsert,
              context,
            })
          : [],
      ]);

    return splitRecordsToUpsert({
      records,
      processedRecords,
      conflictingFieldGroups,
      shouldPreserveExistingRecords,
      shouldUpdateRecordsMatchedByLabel: shouldUpdateRecordsMatchedByName,
      existingRecordsMatchedByUniqueField,
      labelFieldName: labelMatchOnUpsert?.labelFieldName,
      existingRecordsWithSameLabel,
    });
  }

  private async getLabelMatchOnUpsert({
    authContext,
    flatObjectMetadata,
    flatFieldMetadataMaps,
  }: Pick<
    UpsertManyRecordsSplitContext,
    'authContext' | 'flatObjectMetadata' | 'flatFieldMetadataMaps'
  >): Promise<LabelMatchOnUpsert | undefined> {
    const { flatSearchFieldMetadataMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId: authContext.workspace.id,
          flatMapsKeys: ['flatSearchFieldMetadataMaps'],
        },
      );

    return buildLabelMatchOnUpsert({
      flatObjectMetadata,
      flatFieldMetadataMaps,
      flatSearchFieldMetadataMaps,
    });
  }

  private async findRecordsMatchedByUniqueField({
    processedRecords,
    conflictingFieldGroups,
    context,
  }: {
    processedRecords: Partial<ObjectRecord>[];
    conflictingFieldGroups: ConflictingFieldGroup[];
    context: ExistingRecordsLookupContext;
  }): Promise<PartialObjectRecordWithId[]> {
    const whereConditions = buildWhereConditions(
      processedRecords,
      conflictingFieldGroups,
    );

    if (whereConditions.length === 0) {
      return [];
    }

    return this.findExistingRecords({
      context,
      applyCondition: (queryBuilder) =>
        queryBuilder.withDeleted().andWhere(
          new Brackets((bracketedQueryBuilder) => {
            whereConditions.forEach((whereCondition, index) =>
              index === 0
                ? bracketedQueryBuilder.where(whereCondition)
                : bracketedQueryBuilder.orWhere(whereCondition),
            );
          }),
        ),
    });
  }

  private async findLiveRecordsWithSameLabel({
    processedRecords,
    conflictingFieldGroups,
    labelMatchOnUpsert: { labelFieldName, searchVectorFieldName },
    context,
  }: {
    processedRecords: Partial<ObjectRecord>[];
    conflictingFieldGroups: ConflictingFieldGroup[];
    labelMatchOnUpsert: LabelMatchOnUpsert;
    context: ExistingRecordsLookupContext;
  }): Promise<PartialObjectRecordWithId[]> {
    const labelsToMatch = [
      ...new Set(
        processedRecords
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

    const existingRecordsPerCondition = await Promise.all(
      buildRecordLabelMatchConditions({
        objectAlias: context.flatObjectMetadata.nameSingular,
        labelFieldName,
        searchVectorFieldName,
        labelsToMatch,
      }).map(({ condition, parameters }) =>
        this.findExistingRecords({
          context,
          applyCondition: (queryBuilder) =>
            queryBuilder.andWhere(condition, parameters),
        }),
      ),
    );

    return existingRecordsPerCondition.flat();
  }

  private async findExistingRecords({
    context: {
      authContext,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      unreadableFieldMetadataIds,
    },
    applyCondition,
  }: {
    context: ExistingRecordsLookupContext;
    applyCondition: (
      queryBuilder: WorkspaceSelectQueryBuilder,
    ) => WorkspaceSelectQueryBuilder;
  }): Promise<PartialObjectRecordWithId[]> {
    return this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        applyCondition(
          this.workspaceOrmManager
            .getRepository<ObjectRecord>(flatObjectMetadata.nameSingular)
            .createQueryBuilder(flatObjectMetadata.nameSingular),
        )
          .setFindOptions({
            select: getAllSelectableColumnNames({
              unreadableFieldMetadataIds: new Set(unreadableFieldMetadataIds),
              objectMetadata: {
                objectMetadataMapItem: flatObjectMetadata,
                flatFieldMetadataMaps,
              },
            }),
          })
          .getMany<ObjectRecord>(),
      authContext,
    );
  }
}
