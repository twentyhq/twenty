import { Module } from '@nestjs/common';

import { CoreCommonApiModule } from 'src/engine/api/common/core-common-api.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { AggregateChartDataService } from 'src/modules/dashboard/chart-data/services/aggregate-chart-data.service';
import { BarChartDataResolver } from 'src/modules/dashboard/chart-data/resolvers/bar-chart-data.resolver';
import { LineChartDataResolver } from 'src/modules/dashboard/chart-data/resolvers/line-chart-data.resolver';
import { PieChartDataResolver } from 'src/modules/dashboard/chart-data/resolvers/pie-chart-data.resolver';
import { BarChartDataService } from 'src/modules/dashboard/chart-data/services/bar-chart-data.service';
import { ChartDataQueryService } from 'src/modules/dashboard/chart-data/services/chart-data-query.service';
import { ChartPageFilterService } from 'src/modules/dashboard/chart-data/services/chart-page-filter.service';
import { ChartRelationLabelService } from 'src/modules/dashboard/chart-data/services/chart-relation-label.service';
import { LineChartDataService } from 'src/modules/dashboard/chart-data/services/line-chart-data.service';
import { PieChartDataService } from 'src/modules/dashboard/chart-data/services/pie-chart-data.service';

@Module({
  imports: [
    CoreCommonApiModule,
    FeatureFlagModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    ChartDataQueryService,
    ChartPageFilterService,
    ChartRelationLabelService,
    PieChartDataService,
    PieChartDataResolver,
    LineChartDataService,
    LineChartDataResolver,
    BarChartDataService,
    BarChartDataResolver,
    AggregateChartDataService,
  ],
  exports: [
    AggregateChartDataService,
    BarChartDataService,
    LineChartDataService,
    PieChartDataService,
  ],
})
export class ChartDataModule {}
