import { Module } from '@nestjs/common';

import { RecordPositionModule } from 'src/engine/core-modules/record-position/record-position.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutFilterModule } from 'src/engine/metadata-modules/page-layout-filter/page-layout-filter.module';
import { PageLayoutTabModule } from 'src/engine/metadata-modules/page-layout-tab/page-layout-tab.module';
import { PageLayoutWidgetModule } from 'src/engine/metadata-modules/page-layout-widget/page-layout-widget.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { PageLayoutToolsModule } from 'src/engine/metadata-modules/page-layout/tools/page-layout-tools.module';
import { DashboardModule } from 'src/modules/dashboard/dashboard.module';
import { CreateCompleteDashboardTool } from 'src/modules/dashboard/tools/create-complete-dashboard.tool';
import { DuplicateDashboardTool } from 'src/modules/dashboard/tools/duplicate-dashboard.tool';
import { GetDashboardTool } from 'src/modules/dashboard/tools/get-dashboard.tool';
import { ListDashboardsTool } from 'src/modules/dashboard/tools/list-dashboards.tool';
import { UpdateDashboardFiltersTool } from 'src/modules/dashboard/tools/update-dashboard-filters.tool';

@Module({
  imports: [
    DashboardModule,
    PageLayoutToolsModule,
    PageLayoutFilterModule,
    PageLayoutModule,
    PageLayoutTabModule,
    PageLayoutWidgetModule,
    RecordPositionModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    CreateCompleteDashboardTool,
    DuplicateDashboardTool,
    GetDashboardTool,
    ListDashboardsTool,
    UpdateDashboardFiltersTool,
  ],
})
export class DashboardToolsModule {}
