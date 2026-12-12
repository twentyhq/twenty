import { Injectable } from '@nestjs/common';

import { AggregateOperations } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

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
import { ChartDataQueryService } from 'src/modules/dashboard/chart-data/services/chart-data-query.service';
import { type AggregateChartData } from 'src/modules/dashboard/chart-data/types/aggregate-chart-data.type';
import { buildRatioNumeratorGqlOperationFilter } from 'src/modules/dashboard/chart-data/utils/build-ratio-numerator-gql-operation-filter.util';
import { getFieldMetadata } from 'src/modules/dashboard/chart-data/utils/get-field-metadata.util';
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
    private readonly chartDataQueryService: ChartDataQueryService,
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
          value:
            await this.chartDataQueryService.executeAggregateQuery(queryParams),
        };
      }

      const ratioField = getFieldMetadata(
        ratioConfig.fieldMetadataId,
        flatFieldMetadataMaps,
      );

      const [numeratorCount, denominatorCount] = (
        await Promise.all([
          this.chartDataQueryService.executeAggregateQuery({
            ...queryParams,
            aggregateOperation: AggregateOperations.COUNT,
            additionalGqlOperationFilter: buildRatioNumeratorGqlOperationFilter(
              {
                ratioField,
                optionValue: ratioConfig.optionValue,
              },
            ),
          }),
          this.chartDataQueryService.executeAggregateQuery({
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
}
