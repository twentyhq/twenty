import { Injectable } from '@nestjs/common';

import { AggregateOperations } from 'twenty-shared/types';
import { combineFilters, isDefined } from 'twenty-shared/utils';

import { CommonGroupByQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-group-by-query-runner.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { buildObjectIdByNameMaps } from 'src/engine/metadata-modules/flat-object-metadata/utils/build-object-id-by-name-maps.util';
import { type AggregateChartConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/aggregate-chart-configuration.dto';
import { type WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type ChartDataInput } from 'src/modules/dashboard/chart-data/dtos/inputs/chart-data.input';
import {
  ChartDataException,
  ChartDataExceptionCode,
  generateChartDataExceptionMessage,
} from 'src/modules/dashboard/chart-data/exceptions/chart-data.exception';
import { ChartPageFilterService } from 'src/modules/dashboard/chart-data/services/chart-page-filter.service';
import {
  type AggregateChartData,
  type AggregateChartValue,
} from 'src/modules/dashboard/chart-data/types/aggregate-chart-data.type';
import { type ExecuteAggregateQueryParams } from 'src/modules/dashboard/chart-data/types/execute-aggregate-query-params.type';
import { buildAggregateFieldKey } from 'src/modules/dashboard/chart-data/utils/build-aggregate-field-key.util';
import { buildRatioNumeratorGqlOperationFilter } from 'src/modules/dashboard/chart-data/utils/build-ratio-numerator-gql-operation-filter.util';
import { getFieldMetadata } from 'src/modules/dashboard/chart-data/utils/get-field-metadata.util';
import { isDateAggregate } from 'src/modules/dashboard/chart-data/utils/is-date-aggregate.util';
import { transformAggregateValue } from 'src/modules/dashboard/chart-data/utils/transform-aggregate-value.util';
import { wrapChartDataQueryError } from 'src/modules/dashboard/chart-data/utils/wrap-chart-data-query-error.util';

type GetAggregateChartDataParams = Pick<
  ChartDataInput,
  'widgetId' | 'pageFilterValues'
> & {
  workspaceId: string;
  objectMetadataId: string;
  // Any chart's aggregate settings, so a pie chart's total can reuse this query
  configuration: Pick<
    AggregateChartConfigurationDTO,
    | 'aggregateFieldMetadataId'
    | 'aggregateOperation'
    | 'filter'
    | 'timezone'
    | 'ratioAggregateConfig'
  > & { configurationType: WidgetConfigurationType };
  authContext: WorkspaceAuthContext;
};

@Injectable()
export class AggregateChartDataService {
  constructor(
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly commonGroupByQueryRunnerService: CommonGroupByQueryRunnerService,
    private readonly chartPageFilterService: ChartPageFilterService,
  ) {}

  async getAggregateChartData({
    workspaceId,
    objectMetadataId,
    configuration,
    widgetId,
    pageFilterValues,
    authContext,
  }: GetAggregateChartDataParams): Promise<AggregateChartData> {
    try {
      const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
        await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId,
            flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
          },
        );

      const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: objectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      });

      if (!isDefined(flatObjectMetadata)) {
        throw new ChartDataException(
          generateChartDataExceptionMessage(
            ChartDataExceptionCode.OBJECT_METADATA_NOT_FOUND,
            objectMetadataId,
          ),
          ChartDataExceptionCode.OBJECT_METADATA_NOT_FOUND,
        );
      }

      const queryParams = {
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        objectIdByNameSingular: buildObjectIdByNameMaps(flatObjectMetadataMaps)
          .idByNameSingular,
        authContext,
        aggregateFieldMetadataId: configuration.aggregateFieldMetadataId,
        aggregateOperation: configuration.aggregateOperation,
        filter: configuration.filter,
        configurationType: configuration.configurationType,
        widgetId,
        pageFilterValues,
        userTimezone: configuration.timezone ?? 'UTC',
      };

      const ratioConfig = configuration.ratioAggregateConfig;

      if (!isDefined(ratioConfig)) {
        return {
          value: await this.executeAggregateQuery(queryParams),
        };
      }

      const ratioField = getFieldMetadata(
        ratioConfig.fieldMetadataId,
        flatFieldMetadataMaps,
      );

      const [numeratorCount, denominatorCount] = (
        await Promise.all([
          this.executeAggregateQuery({
            ...queryParams,
            aggregateOperation: AggregateOperations.COUNT,
            additionalGqlOperationFilter: buildRatioNumeratorGqlOperationFilter(
              {
                ratioField,
                optionValue: ratioConfig.optionValue,
              },
            ),
          }),
          this.executeAggregateQuery({
            ...queryParams,
            aggregateOperation: AggregateOperations.COUNT,
          }),
        ])
      ).map(Number);

      return {
        value:
          denominatorCount === 0
            ? 0
            : (numeratorCount / denominatorCount) * 100,
        ratio: { numeratorCount, denominatorCount },
      };
    } catch (error) {
      throw wrapChartDataQueryError(
        error,
        'Aggregate chart data retrieval failed',
      );
    }
  }

  private async executeAggregateQuery({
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
    const { gqlOperationFilter } =
      await this.chartPageFilterService.buildGqlOperationFilterOrThrow({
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
}
