import { Module } from '@nestjs/common';

import { RecordPositionModule } from 'src/engine/core-modules/record-position/record-position.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutTabModule } from 'src/engine/metadata-modules/page-layout-tab/page-layout-tab.module';
import { PageLayoutWidgetModule } from 'src/engine/metadata-modules/page-layout-widget/page-layout-widget.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { PageLayoutToolsModule } from 'src/engine/metadata-modules/page-layout/tools/page-layout-tools.module';
import { ChartDataModule } from 'src/modules/dashboard/chart-data/chart-data.module';
import { DashboardModule } from 'src/modules/dashboard/dashboard.module';
import { CreateCompleteDashboardTool } from 'src/modules/dashboard/tools/create-complete-dashboard.tool';
import { DeleteDashboardTool } from 'src/modules/dashboard/tools/delete-dashboard.tool';
import { DuplicateDashboardTool } from 'src/modules/dashboard/tools/duplicate-dashboard.tool';
import { GetDashboardTool } from 'src/modules/dashboard/tools/get-dashboard.tool';
import { GetPageLayoutWidgetDataTool } from 'src/modules/dashboard/tools/get-page-layout-widget-data.tool';
import { ListDashboardsTool } from 'src/modules/dashboard/tools/list-dashboards.tool';
import { UpdateDashboardTool } from 'src/modules/dashboard/tools/update-dashboard.tool';

@Module({
  imports: [
    ChartDataModule,
    DashboardModule,
    PageLayoutToolsModule,
    PageLayoutModule,
    PageLayoutTabModule,
    PageLayoutWidgetModule,
    RecordPositionModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    CreateCompleteDashboardTool,
    DeleteDashboardTool,
    DuplicateDashboardTool,
    GetDashboardTool,
    GetPageLayoutWidgetDataTool,
    ListDashboardsTool,
    UpdateDashboardTool,
  ],
})
export class DashboardToolsModule {}
