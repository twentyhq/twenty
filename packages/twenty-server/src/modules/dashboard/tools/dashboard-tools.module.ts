import { Module } from '@nestjs/common';

import { PageLayoutToolsModule } from 'src/engine/metadata-modules/page-layout/tools/page-layout-tools.module';
import { ChartDataModule } from 'src/modules/dashboard/chart-data/chart-data.module';
import { DashboardModule } from 'src/modules/dashboard/dashboard.module';
import { DuplicatePageLayoutTool } from 'src/modules/dashboard/tools/duplicate-page-layout.tool';
import { GetWidgetDataTool } from 'src/modules/dashboard/tools/get-widget-data.tool';

@Module({
  imports: [ChartDataModule, DashboardModule, PageLayoutToolsModule],
  providers: [DuplicatePageLayoutTool, GetWidgetDataTool],
})
export class DashboardToolsModule {}
