import { Injectable } from '@nestjs/common';

import { GROUP_BY_MAX_RECORDS_FROM_RELATION } from 'twenty-shared/constants';
import { type ObjectRecord } from 'twenty-shared/types';
import { combineFilters, isDefined } from 'twenty-shared/utils';
import { ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { CommonBaseQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-base-query-runner.service';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { GroupByDefinition } from 'src/engine/api/common/common-query-runners/types/group-by-definition.type';
import { GroupByField } from 'src/engine/api/common/common-query-runners/types/group-by-field.type';
import { assertGroupByFieldsAreReadableOrThrow } from 'src/engine/api/common/common-query-runners/utils/assert-group-by-fields-are-readable-or-throw.util';
import { computeMaxFieldCountPerRecord } from 'src/engine/api/common/common-query-runners/utils/compute-max-field-count-per-record.util';
import { getGroupByDefinitions } from 'src/engine/api/common/common-query-runners/utils/get-group-by-definitions.util';
import { getObjectAlias } from 'src/engine/api/common/common-query-runners/utils/get-object-alias-for-group-by.util';
import { isGroupByRelationField } from 'src/engine/api/common/common-query-runners/utils/is-group-by-relation-field.util';
import { CommonBaseQueryRunnerContext } from 'src/engine/api/common/types/common-base-query-runner-context.type';
import { type CommonQueryRunResult } from 'src/engine/api/common/types/common-query-result.type';
import { CommonExtendedQueryRunnerContext } from 'src/engine/api/common/types/common-extended-query-runner-context.type';
import { CommonGroupByOutputItem } from 'src/engine/api/common/types/common-group-by-output-item.type';
import {
  CommonExtendedInput,
  CommonInput,
  CommonQueryNames,
  GroupByQueryArgs,
} from 'src/engine/api/common/types/common-query-args.type';
import { CommonSelectedFieldsResult } from 'src/engine/api/common/types/common-selected-fields-result.type';
import { CommonQueryParser } from 'src/engine/api/common/common-query-parsers/common-query.parser';
import { formatResultWithGroupByDimensionValues } from 'src/engine/api/common/common-query-runners/group-by/utils/format-result-with-group-by-dimension-values.util';
import { ViewRecordQueryService } from 'src/engine/api/common/common-query-runners/view/services/view-record-query.service';
import { GroupByWithRecordsService } from 'src/engine/api/common/common-query-runners/group-by/services/group-by-with-records.service';
import { RECORDS_PER_GROUP_LIMIT } from 'src/engine/api/common/common-query-runners/group-by/services/group-by-with-records.constants';
import { getGroupLimit } from 'src/engine/api/common/common-query-runners/group-by/utils/get-group-limit.util';
import { ProcessAggregateHelper } from 'src/engine/api/common/utils/process-aggregate.helper';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { formatColumnNameForRelationField } from 'src/engine/twenty-orm/utils/format-column-name-for-relation-field.util';
import { type WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';
import { type CommonQueryResultProcessingArgs } from 'src/engine/api/common/types/common-query-result-processing-args.type';

@Injectable()
export class CommonGroupByQueryRunnerService extends CommonBaseQueryRunnerService<
  GroupByQueryArgs,
  CommonGroupByOutputItem[]
> {
  constructor(
    private readonly viewRecordQueryService: ViewRecordQueryService,
    private readonly groupByWithRecordsService: GroupByWithRecordsService,
  ) {
    super();
  }

  protected readonly operationName = CommonQueryNames.GROUP_BY;
  protected readonly isReadOnly = true;

  async run(
    args: CommonExtendedInput<GroupByQueryArgs>,
    queryRunnerContext: CommonExtendedQueryRunnerContext,
  ): Promise<CommonQueryRunResult<CommonGroupByOutputItem[]>> {
    const {
      commonQueryParser,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      authContext,
      permissionsPrincipals,
    } = queryRunnerContext;

    const objectAlias = getObjectAlias(flatObjectMetadata);

    const readRepository = this.getReadRepository(queryRunnerContext);

    const queryBuilder = readRepository.createQueryBuilder(objectAlias);

    const groupByFields =
      this.groupByArgProcessor.validateAndTransformGroupByFieldsOrThrow({
        groupBy: args.groupBy,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      });

    assertGroupByFieldsAreReadableOrThrow({
      groupByFields,
      recordReadRestrictions: queryBuilder.recordReadRestrictions,
      flatObjectMetadata,
      flatObjectMetadataMaps,
    });

    this.addJoinForGroupByOnRelationFields({
      queryBuilder,
      groupByFields,
      objectAlias,
    });

    const appliedFilters = args.filter ?? ({} as ObjectRecordFilter);

    await this.addFiltersToQueryBuilder({
      args,
      appliedFilters,
      queryBuilder,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      workspaceId: authContext.workspace.id,
      currentWorkspaceMemberId: isUserAuthContext(authContext)
        ? authContext.workspaceMemberId
        : undefined,
      commonQueryParser,
      permissionsPrincipals,
    });

    const queryBuilderWithFiltersAndWithoutGroupBy = queryBuilder.clone();

    ProcessAggregateHelper.addSelectedAggregatedFieldsQueriesToQueryBuilder({
      selectedAggregatedFields: args.selectedFieldsResult.aggregates,
      queryBuilder,
      objectMetadataNameSingular: objectAlias,
    });

    const groupByDefinitions = getGroupByDefinitions({
      groupByFields,
      objectMetadataNameSingular: objectAlias,
    });

    groupByDefinitions.forEach((groupByColumn, index) => {
      queryBuilder.addSelect(groupByColumn.expression, groupByColumn.alias);

      if (index === 0) {
        queryBuilder.groupBy(groupByColumn.expression);
      } else {
        queryBuilder.addGroupBy(groupByColumn.expression);
      }
    });

    commonQueryParser.applyGroupByOrderToBuilder({
      queryBuilder,
      orderBy: args.orderBy ?? [],
      groupByFields,
    });

    const shouldIncludeRecords = args.includeRecords ?? false;

    if (shouldIncludeRecords) {
      return this.groupByWithRecordsService.resolveWithRecords({
        queryBuilderWithFiltersAndWithoutGroupBy,
        queryBuilderWithGroupBy: queryBuilder,
        readRepository,
        groupByDefinitions,
        selectedFieldsResult: args.selectedFieldsResult,
        queryRunnerContext,
        orderByForRecords: args.orderByForRecords ?? [],
        groupLimit: args.limit,
        offsetForRecords: args.offsetForRecords,
        nestedRelationsReadPathOptions:
          this.getNestedRelationsReadPathOptions(),
      });
    }

    return {
      result: await this.resolveWithoutRecords({
        queryBuilder,
        groupByDefinitions,
        selectedFieldsResult: args.selectedFieldsResult,
        groupLimit: args.limit,
      }),
      relationAggregatedValues: {},
    };
  }

  protected getResultRecords(
    results: CommonGroupByOutputItem[],
  ): ObjectRecord[] {
    return results.flatMap((group) => group.records ?? []);
  }

  async processQueryResult({
    queryResult,
  }: Pick<
    CommonQueryResultProcessingArgs<CommonGroupByOutputItem[]>,
    'queryResult'
  >): Promise<CommonGroupByOutputItem[]> {
    return queryResult;
  }

  private async addFiltersToQueryBuilder({
    args,
    appliedFilters,
    queryBuilder,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    workspaceId,
    currentWorkspaceMemberId,
    commonQueryParser,
    permissionsPrincipals,
  }: {
    args: GroupByQueryArgs;
    appliedFilters: ObjectRecordFilter;
    queryBuilder: WorkspaceSelectQueryBuilder;
    flatObjectMetadata: FlatObjectMetadata;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMaps;
    workspaceId: string;
    currentWorkspaceMemberId: string | undefined;
    commonQueryParser: CommonQueryParser;
    permissionsPrincipals: CommonExtendedQueryRunnerContext['permissionsPrincipals'];
  }): Promise<void> {
    const objectAlias = getObjectAlias(flatObjectMetadata);

    if (isDefined(args.viewId)) {
      appliedFilters = combineFilters([
        appliedFilters,
        await this.viewRecordQueryService.buildRecordFilter({
          viewId: args.viewId,
          workspaceId,
          currentWorkspaceMemberId,
          flatObjectMetadata,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
          permissionsPrincipals,
        }),
      ]);
    }

    commonQueryParser.applyFilterToBuilder({
      queryBuilder,
      objectNameSingular: objectAlias,
      recordFilter: appliedFilters,
    });

    commonQueryParser.applyDeletedAtToBuilder({
      queryBuilder,
      recordFilter: appliedFilters,
    });
  }

  private async resolveWithoutRecords({
    queryBuilder,
    groupByDefinitions,
    selectedFieldsResult,
    groupLimit,
  }: {
    queryBuilder: WorkspaceSelectQueryBuilder;
    groupByDefinitions: GroupByDefinition[];
    selectedFieldsResult: CommonSelectedFieldsResult;
    groupLimit?: number;
  }): Promise<CommonGroupByOutputItem[]> {
    const effectiveGroupLimit = getGroupLimit(groupLimit);

    queryBuilder.limit(effectiveGroupLimit);

    const result = await queryBuilder.getRawMany();

    return formatResultWithGroupByDimensionValues({
      groupsResult: result,
      groupByDefinitions,
      aggregateFieldNames: Object.keys(selectedFieldsResult.aggregates),
    });
  }

  private addJoinForGroupByOnRelationFields({
    queryBuilder,
    groupByFields,
    objectAlias,
  }: {
    queryBuilder: WorkspaceSelectQueryBuilder;
    groupByFields: GroupByField[];
    objectAlias: string;
  }): void {
    const joinAliasSet = new Set<string>();

    for (const groupByField of groupByFields) {
      if (isGroupByRelationField(groupByField)) {
        const joinAlias = groupByField.fieldMetadata.name;

        if (
          !groupByField.fieldMetadata.settings ||
          !isMorphOrRelationFlatFieldMetadata(groupByField.fieldMetadata)
        ) {
          throw new CommonQueryRunnerException(
            `Field metadata settings are missing or invalid for field ${groupByField.fieldMetadata.name}`,
            CommonQueryRunnerExceptionCode.INTERNAL_SERVER_ERROR,
            { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
          );
        }

        const joinColumnName = formatColumnNameForRelationField(
          groupByField.fieldMetadata.name,
          groupByField.fieldMetadata.settings,
        );

        if (!joinAliasSet.has(joinAlias)) {
          queryBuilder.leftJoin(
            `${objectAlias}.${joinAlias}`,
            `${joinAlias}`,
            `"${objectAlias}"."${joinColumnName}" = "${joinAlias}"."id"`,
          );
          joinAliasSet.add(joinAlias);
        }
      }
    }
  }

  async validate(
    args: CommonInput<GroupByQueryArgs>,
    queryRunnerContext: CommonBaseQueryRunnerContext,
  ): Promise<void> {
    const normalizedGroupBy = this.groupByArgProcessor.process({
      groupBy: args.groupBy,
    });

    this.groupByArgProcessor.validateAndTransformGroupByFieldsOrThrow({
      groupBy: normalizedGroupBy,
      flatObjectMetadata: queryRunnerContext.flatObjectMetadata,
      flatObjectMetadataMaps: queryRunnerContext.flatObjectMetadataMaps,
      flatFieldMetadataMaps: queryRunnerContext.flatFieldMetadataMaps,
    });
  }

  async computeArgs(
    args: CommonInput<GroupByQueryArgs>,
    queryRunnerContext: CommonBaseQueryRunnerContext,
  ): Promise<CommonInput<GroupByQueryArgs>> {
    const {
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = queryRunnerContext;

    return {
      ...args,
      groupBy: this.groupByArgProcessor.process({
        groupBy: args.groupBy,
      }),
      orderBy: this.orderByWithGroupByArgProcessor.process({
        orderBy: args.orderBy,
      }),
      orderByForRecords: this.orderByArgProcessor.process({
        orderBy: args.orderByForRecords,
      }),
      filter: this.filterArgProcessor.process({
        filter: args.filter,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
    };
  }

  protected override computeQueryComplexity(
    selectedFieldsResult: CommonSelectedFieldsResult,
    args: CommonInput<GroupByQueryArgs>,
    _queryRunnerContext: CommonBaseQueryRunnerContext,
  ): number {
    const groupByQueryComplexity = 1;
    const simpleFieldsComplexity = 1;
    const selectedFieldsComplexity =
      simpleFieldsComplexity + selectedFieldsResult.relationFieldsCount;

    return (args.includeRecords ?? false)
      ? groupByQueryComplexity +
          selectedFieldsComplexity * getGroupLimit(args.limit)
      : groupByQueryComplexity;
  }

  protected override computeQueryComplexityV2(
    selectedFieldsResult: CommonSelectedFieldsResult,
    args: CommonExtendedInput<GroupByQueryArgs>,
    queryRunnerContext: CommonBaseQueryRunnerContext,
  ): number {
    const {
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = queryRunnerContext;

    const aggregateCount = Object.keys(selectedFieldsResult.aggregates).length;

    const recordFieldCount = args.includeRecords
      ? RECORDS_PER_GROUP_LIMIT *
        computeMaxFieldCountPerRecord({
          selection: selectedFieldsResult,
          flatObjectMetadata,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
          recordLimitPerOneToManyRelation: GROUP_BY_MAX_RECORDS_FROM_RELATION,
        })
      : 0;

    return (
      getGroupLimit(args.limit) *
      (args.groupBy.length + aggregateCount + recordFieldCount)
    );
  }
}
