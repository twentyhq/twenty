import { Injectable, Logger } from '@nestjs/common';

import { findManyFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';

import { type ObjectRecordOrderBy } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { isNonEmptyArray } from '@sniptt/guards';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { DEFAULT_ID_ORDER_BY_TIEBREAKER } from 'src/engine/api/common/constants/default-id-order-by-tiebreaker.constant';
import { buildRelationSelectionFromDepth } from 'src/engine/api/common/common-select-fields/utils/build-relation-selection-from-depth.util';
import { CommonSelectFieldsBuilder } from 'src/engine/api/common/common-select-fields/common-select-fields-builder';
import { type CommonSelectedFields } from 'src/engine/api/common/types/common-selected-fields-result.type';
import {
  type CommonApiContext,
  CommonApiContextBuilderService,
} from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type FindRecordsParams } from 'src/engine/core-modules/record-crud/types/find-records-params.type';
import { type FindRecordsResult } from 'src/engine/core-modules/record-crud/types/find-records-result.type';
import { buildEffectiveSelectedFields } from 'src/engine/core-modules/record-crud/utils/build-effective-selected-fields.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { isDefined } from 'twenty-shared/utils';

@Injectable()
export class FindRecordsService {
  private readonly logger = new Logger(FindRecordsService.name);

  constructor(
    private readonly commonFindManyRunner: CommonFindManyQueryRunnerService,
    private readonly commonApiContextBuilder: CommonApiContextBuilderService,
    private readonly commonSelectFieldsBuilder: CommonSelectFieldsBuilder,
  ) {}

  async execute(
    params: FindRecordsParams,
  ): Promise<ToolOutput<FindRecordsResult>> {
    const {
      objectName,
      filter,
      orderBy,
      limit,
      offset = 0,
      authContext,
      select,
      shouldBuildEffectiveSelectFields,
    } = params;

    if (shouldBuildEffectiveSelectFields && !isNonEmptyArray(select)) {
      return {
        success: false,
        message: 'Select at least one field in select parameter',
        error: 'Select is required',
      };
    }

    try {
      const {
        queryRunnerContext,
        selectedFields: allSelectableFields,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        unreadableFieldMetadataIds,
      } = await this.commonApiContextBuilder.build({
        authContext,
        objectName,
      });

      const { effectiveSelectedFields, warnings, filterSummary } =
        shouldBuildEffectiveSelectFields && isDefined(select)
          ? buildEffectiveSelectedFields({
              select,
              filter,
              orderBy,
              objectName,
              flatObjectMetadata,
              flatFieldMetadataMaps,
              flatObjectMetadataMaps,
              selectedFields: allSelectableFields,
              unreadableFieldMetadataIds,
              selectableRelationFields:
                await this.buildSelectableRelationFields({
                  authContext,
                  flatObjectMetadata,
                  flatObjectMetadataMaps,
                  flatFieldMetadataMaps,
                }),
            })
          : {
              effectiveSelectedFields: allSelectableFields,
              warnings: [],
              filterSummary: '',
            };

      // Add id to orderBy for consistent pagination
      const orderByWithIdCondition: ObjectRecordOrderBy = [
        ...(orderBy ?? []).filter((item) => item !== undefined),
        DEFAULT_ID_ORDER_BY_TIEBREAKER,
      ];

      const {
        results: { records, totalCount, pageInfo },
      } = await this.commonFindManyRunner.execute(
        {
          filter,
          orderBy: orderByWithIdCondition,
          first: limit ? Math.min(limit, QUERY_MAX_RECORDS) : QUERY_MAX_RECORDS,
          offset,
          selectedFields: {
            ...effectiveSelectedFields,
            aggregates: ['totalCount'],
          },
        },
        queryRunnerContext,
      );

      this.logger.log(`Found ${records.length} records in ${objectName}`);

      const end = offset + records.length;
      const total = isDefined(totalCount)
        ? `${totalCount} ${objectName} records match.`
        : `Total ${objectName} matches unavailable. Ignore the zero placeholder in count.`;
      const page =
        records.length > 0
          ? `Showing rows ${offset + 1}–${end}.`
          : `No rows at offset ${offset}.`;
      const message = [
        total,
        page,
        pageInfo.hasNextPage && records.length > 0
          ? `Use offset ${end} only to list more rows.`
          : '',
        filterSummary ? `Visible filter fields: ${filterSummary}.` : '',
        isNonEmptyArray(warnings)
          ? 'Some requested fields were omitted. See warnings before inferring blank values.'
          : '',
      ]
        .filter(Boolean)
        .join(' ');

      return {
        success: true,
        message,
        result: {
          records,
          count: totalCount ?? 0,
          hasNextPage: pageInfo.hasNextPage,
        },
        ...(isNonEmptyArray(warnings) ? { warnings } : {}),
      };
    } catch (error) {
      this.logger.error(`Failed to find records: ${error}`);

      return {
        success: false,
        message:
          shouldBuildEffectiveSelectFields &&
          error instanceof CommonQueryRunnerException &&
          error.code === CommonQueryRunnerExceptionCode.INVALID_ARGS_FILTER
            ? `Invalid filter on ${objectName}. Check the schema or list_fields. For indirect relationships, filter the link object first, then look up the returned IDs.`
            : `Failed to find ${objectName} records`,
        error:
          error instanceof Error ? error.message : 'Failed to find records',
      };
    }
  }

  private async buildSelectableRelationFields({
    authContext,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  }: Pick<
    CommonApiContext,
    'flatObjectMetadata' | 'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
  > &
    Pick<FindRecordsParams, 'authContext'>): Promise<
    CommonSelectedFields['relations']
  > {
    const { readableObjectMetadataIds, unreadableFieldMetadataIds } =
      await this.commonSelectFieldsBuilder.findObjectSelectionMetadataIdsOrThrow(
        {
          authContext,
          objectMetadataId: flatObjectMetadata.id,
          flatObjectMetadataMaps,
          shouldIncludeRelationTargets: true,
        },
      );

    return buildRelationSelectionFromDepth({
      flatFields: findManyFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityIds: flatObjectMetadata.fieldIds,
        flatEntityMaps: flatFieldMetadataMaps,
      }),
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      unreadableFieldMetadataIds,
      readableObjectMetadataIds,
      depth: 1,
      onlyUseLabelIdentifierFieldsInRelations: true,
    });
  }
}
