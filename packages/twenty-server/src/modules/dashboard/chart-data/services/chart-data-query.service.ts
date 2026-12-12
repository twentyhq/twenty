import { Injectable } from '@nestjs/common';

import { OrderByWithGroupBy } from 'twenty-shared/types';
import {
  combineFilters,
  isDefined,
  isFieldMetadataArrayKind,
  isFieldMetadataDateKind,
} from 'twenty-shared/utils';

import { type CommonSelectedFields } from 'src/engine/api/common/types/common-selected-fields-result.type';
import { ObjectRecordGroupBy } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { CommonGroupByQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-group-by-query-runner.service';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { GRAPH_DEFAULT_DATE_GRANULARITY } from 'src/modules/dashboard/chart-data/constants/graph-default-date-granularity.constant';
import { GRAPH_DEFAULT_ORDER_BY } from 'src/modules/dashboard/chart-data/constants/graph-default-order-by.constant';
import {
  ChartDataException,
  ChartDataExceptionCode,
  generateChartDataExceptionMessage,
} from 'src/modules/dashboard/chart-data/exceptions/chart-data.exception';
import { ChartPageFilterService } from 'src/modules/dashboard/chart-data/services/chart-page-filter.service';
import { type AggregateChartValue } from 'src/modules/dashboard/chart-data/types/aggregate-chart-data.type';
import { type ExecuteAggregateQueryParams } from 'src/modules/dashboard/chart-data/types/execute-aggregate-query-params.type';
import { type ExecuteGroupByQueryParams } from 'src/modules/dashboard/chart-data/types/execute-group-by-query-params.type';
import { GroupByRawResult } from 'src/modules/dashboard/chart-data/types/group-by-raw-result.type';
import { buildAggregateFieldKey } from 'src/modules/dashboard/chart-data/utils/build-aggregate-field-key.util';
import { buildChartGqlOperationFilterOrThrow } from 'src/modules/dashboard/chart-data/utils/build-chart-gql-operation-filter-or-throw.util';
import {
  buildGroupByFieldObject,
  type GroupByFieldObject,
} from 'src/modules/dashboard/chart-data/utils/build-group-by-field-object.util';
import { buildNonEmptyChartGroupFilter } from 'src/modules/dashboard/chart-data/utils/build-non-empty-chart-group-filter.util';
import { getFieldMetadata } from 'src/modules/dashboard/chart-data/utils/get-field-metadata.util';
import { getGroupByOrderBy } from 'src/modules/dashboard/chart-data/utils/get-group-by-order-by.util';
import { isDateAggregate } from 'src/modules/dashboard/chart-data/utils/is-date-aggregate.util';
import { isRelationNestedFieldDateKind } from 'src/modules/dashboard/chart-data/utils/is-relation-nested-field-date-kind.util';
import { transformAggregateValue } from 'src/modules/dashboard/chart-data/utils/transform-aggregate-value.util';

@Injectable()
export class ChartDataQueryService {
  constructor(
    private readonly commonGroupByQueryRunnerService: CommonGroupByQueryRunnerService,
    private readonly chartPageFilterService: ChartPageFilterService,
  ) {}

  async executeGroupByQuery({
    flatObjectMetadata,
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
    objectIdByNameSingular,
    authContext,
    groupByFieldMetadataId,
    groupBySubFieldName,
    aggregateFieldMetadataId,
    aggregateOperation,
    filter,
    configurationType,
    widgetId,
    pageFilterValues,
    dateGranularity,
    userTimezone,
    firstDayOfTheWeek,
    limit,
    primaryAxisOrderBy,
    secondaryGroupByFieldMetadataId,
    secondaryGroupBySubFieldName,
    secondaryDateGranularity,
    secondaryAxisOrderBy,
    splitMultiValueFields,
    shouldIncludeUngroupedAggregate = false,
    shouldHideEmptyCategory = false,
  }: ExecuteGroupByQueryParams): Promise<{
    rawResults: GroupByRawResult[];
    ungroupedAggregate?: string;
  }> {
    const { gqlOperationFilter, pageFilterRecordFilters } =
      await this.buildGqlOperationFilter({
        flatObjectMetadata,
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        authContext,
        filter,
        configurationType,
        widgetId,
        pageFilterValues,
        userTimezone,
      });

    const primaryGroupByField = getFieldMetadata(
      groupByFieldMetadataId,
      flatFieldMetadataMaps,
    );

    const aggregateField = getFieldMetadata(
      aggregateFieldMetadataId,
      flatFieldMetadataMaps,
    );

    const isPrimaryFieldDate = isFieldMetadataDateKind(
      primaryGroupByField.type,
    );

    const isPrimaryNestedDate = isRelationNestedFieldDateKind({
      relationFieldMetadata: primaryGroupByField,
      relationNestedFieldName: groupBySubFieldName ?? undefined,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    const shouldApplyPrimaryDateGranularity =
      isPrimaryFieldDate || isPrimaryNestedDate;

    const shouldSplitMultiValueFields = splitMultiValueFields ?? true;

    const shouldUnnestPrimary =
      shouldSplitMultiValueFields &&
      isFieldMetadataArrayKind(primaryGroupByField.type);

    const groupBy: GroupByFieldObject[] = [];

    groupBy.push(
      buildGroupByFieldObject({
        fieldMetadata: primaryGroupByField,
        subFieldName: groupBySubFieldName,
        dateGranularity: shouldApplyPrimaryDateGranularity
          ? (dateGranularity ?? GRAPH_DEFAULT_DATE_GRANULARITY)
          : undefined,
        firstDayOfTheWeek,
        isNestedDateField: isPrimaryNestedDate,
        timeZone: userTimezone,
        shouldUnnest: shouldUnnestPrimary,
      }),
    );

    const orderBy: OrderByWithGroupBy = [];

    const primaryOrderBy = getGroupByOrderBy({
      graphOrderBy: primaryAxisOrderBy ?? GRAPH_DEFAULT_ORDER_BY,
      groupByFieldMetadata: primaryGroupByField,
      groupBySubFieldName,
      aggregateOperation,
      aggregateFieldMetadata: aggregateField,
      dateGranularity: shouldApplyPrimaryDateGranularity
        ? (dateGranularity ?? GRAPH_DEFAULT_DATE_GRANULARITY)
        : undefined,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    if (isDefined(primaryOrderBy)) {
      orderBy.push(...primaryOrderBy);
    }

    if (isDefined(secondaryGroupByFieldMetadataId)) {
      const secondaryGroupByField = getFieldMetadata(
        secondaryGroupByFieldMetadataId,
        flatFieldMetadataMaps,
      );

      const isSecondaryFieldDate = isFieldMetadataDateKind(
        secondaryGroupByField.type,
      );
      const isSecondaryNestedDate = isRelationNestedFieldDateKind({
        relationFieldMetadata: secondaryGroupByField,
        relationNestedFieldName: secondaryGroupBySubFieldName ?? undefined,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      });

      const shouldApplySecondaryDateGranularity =
        isSecondaryFieldDate || isSecondaryNestedDate;

      const shouldUnnestSecondary =
        shouldSplitMultiValueFields &&
        isFieldMetadataArrayKind(secondaryGroupByField.type);

      if (shouldUnnestPrimary && shouldUnnestSecondary) {
        throw new ChartDataException(
          generateChartDataExceptionMessage(
            ChartDataExceptionCode.INVALID_WIDGET_CONFIGURATION,
            'Split multiple values can only be enabled when one grouped field is multi-value.',
          ),
          ChartDataExceptionCode.INVALID_WIDGET_CONFIGURATION,
        );
      }

      groupBy.push(
        buildGroupByFieldObject({
          fieldMetadata: secondaryGroupByField,
          subFieldName: secondaryGroupBySubFieldName,
          dateGranularity: shouldApplySecondaryDateGranularity
            ? (secondaryDateGranularity ?? GRAPH_DEFAULT_DATE_GRANULARITY)
            : undefined,
          firstDayOfTheWeek,
          isNestedDateField: isSecondaryNestedDate,
          timeZone: userTimezone,
          shouldUnnest: shouldUnnestSecondary,
        }),
      );

      if (isDefined(secondaryAxisOrderBy)) {
        const secondaryOrderBy = getGroupByOrderBy({
          graphOrderBy: secondaryAxisOrderBy,
          groupByFieldMetadata: secondaryGroupByField,
          groupBySubFieldName: secondaryGroupBySubFieldName,
          aggregateOperation,
          aggregateFieldMetadata: aggregateField,
          dateGranularity: shouldApplySecondaryDateGranularity
            ? (secondaryDateGranularity ?? GRAPH_DEFAULT_DATE_GRANULARITY)
            : undefined,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
        });

        if (isDefined(secondaryOrderBy)) {
          orderBy.push(...secondaryOrderBy);
        }
      }
    }

    const aggregateFieldKey = buildAggregateFieldKey({
      aggregateOperation,
      aggregateFieldMetadata: aggregateField,
    });

    const selectedFields: CommonSelectedFields = {
      fields: {},
      aggregates: [aggregateFieldKey],
      relations: {},
    };

    const queryContext = {
      authContext,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      objectIdByNameSingular,
    };

    const shouldQueryUngroupedAggregate =
      shouldIncludeUngroupedAggregate && isDefined(pageFilterRecordFilters);
    const ungroupedFilter =
      shouldQueryUngroupedAggregate && shouldHideEmptyCategory
        ? combineFilters([
            gqlOperationFilter,
            buildNonEmptyChartGroupFilter({
              fieldMetadata: primaryGroupByField,
              subFieldName: groupBySubFieldName,
              shouldUnnest: shouldUnnestPrimary,
            }),
          ])
        : gqlOperationFilter;

    const [grouped, ungrouped] = await Promise.all([
      this.commonGroupByQueryRunnerService.execute(
        {
          filter: gqlOperationFilter,
          orderBy: orderBy.length > 0 ? orderBy : undefined,
          groupBy: groupBy as ObjectRecordGroupBy,
          selectedFields,
          limit,
        },
        queryContext,
      ),
      shouldQueryUngroupedAggregate
        ? this.commonGroupByQueryRunnerService.execute(
            {
              filter: ungroupedFilter,
              groupBy: [],
              selectedFields,
              limit: 1,
            },
            queryContext,
          )
        : undefined,
    ]);

    const ungroupedValue = ungrouped?.results[0]?.[aggregateFieldKey];

    return {
      rawResults: grouped.results.map((result) => ({
        groupByDimensionValues: result.groupByDimensionValues ?? [],
        aggregateValue: transformAggregateValue({
          rawValue: result[aggregateFieldKey],
          aggregateFieldType: aggregateField.type,
          aggregateOperation,
        }),
      })),
      ungroupedAggregate: isDefined(ungroupedValue)
        ? String(ungroupedValue)
        : undefined,
    };
  }

  async executeAggregateQuery({
    flatObjectMetadata,
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
    objectIdByNameSingular,
    authContext,
    aggregateFieldMetadataId,
    aggregateOperation,
    filter,
    additionalGqlOperationFilter,
    configurationType,
    widgetId,
    pageFilterValues,
    userTimezone,
  }: ExecuteAggregateQueryParams): Promise<AggregateChartValue> {
    const { gqlOperationFilter } = await this.buildGqlOperationFilter({
      flatObjectMetadata,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      authContext,
      filter,
      configurationType,
      widgetId,
      pageFilterValues,
      userTimezone,
    });

    const aggregateField = getFieldMetadata(
      aggregateFieldMetadataId,
      flatFieldMetadataMaps,
    );

    const aggregateFieldKey = buildAggregateFieldKey({
      aggregateOperation,
      aggregateFieldMetadata: aggregateField,
    });

    const { results } = await this.commonGroupByQueryRunnerService.execute(
      {
        filter: isDefined(additionalGqlOperationFilter)
          ? combineFilters([gqlOperationFilter, additionalGqlOperationFilter])
          : gqlOperationFilter,
        groupBy: [],
        selectedFields: {
          fields: {},
          aggregates: [aggregateFieldKey],
          relations: {},
        },
        limit: 1,
      },
      {
        authContext,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        objectIdByNameSingular,
      },
    );

    const rawValue = results[0]?.[aggregateFieldKey];
    const isDateResult = isDateAggregate({
      aggregateFieldType: aggregateField.type,
      aggregateOperation,
    });

    if (isDateResult && !isDefined(rawValue)) {
      return null;
    }

    if (isDateResult) {
      return String(rawValue);
    }

    return transformAggregateValue({
      rawValue,
      aggregateFieldType: aggregateField.type,
      aggregateOperation,
    });
  }

  private async buildGqlOperationFilter({
    flatObjectMetadata,
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
    authContext,
    filter,
    configurationType,
    widgetId,
    pageFilterValues,
    userTimezone,
  }: Pick<
    ExecuteGroupByQueryParams,
    | 'flatObjectMetadata'
    | 'flatFieldMetadataMaps'
    | 'flatObjectMetadataMaps'
    | 'authContext'
    | 'filter'
    | 'configurationType'
    | 'widgetId'
    | 'pageFilterValues'
    | 'userTimezone'
  >) {
    const pageFilterRecordFilters =
      await this.chartPageFilterService.resolvePageFilterRecordFiltersOrThrow({
        workspaceId: authContext.workspace.id,
        objectMetadataId: flatObjectMetadata.id,
        configurationType,
        widgetId,
        pageFilterValues,
        userTimezone,
        flatFieldMetadataMaps,
      });

    const gqlOperationFilter = buildChartGqlOperationFilterOrThrow({
      chartFilter: filter,
      pageFilterRecordFilters: pageFilterRecordFilters ?? [],
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      userTimezone,
      currentWorkspaceMemberId: isUserAuthContext(authContext)
        ? authContext.workspaceMemberId
        : undefined,
    });

    return { gqlOperationFilter, pageFilterRecordFilters };
  }
}
