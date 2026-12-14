import { Module } from '@nestjs/common';

import { RecordPositionModule } from 'src/engine/core-modules/record-position/record-position.module';
import { PageLayoutTabModule } from 'src/engine/metadata-modules/page-layout-tab/page-layout-tab.module';
import { PageLayoutWidgetModule } from 'src/engine/metadata-modules/page-layout-widget/page-layout-widget.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { DeletePageLayoutTool } from 'src/engine/metadata-modules/page-layout/tools/delete-page-layout.tool';
import { GetPageLayoutTool } from 'src/engine/metadata-modules/page-layout/tools/get-page-layout.tool';
import { ListPageLayoutsTool } from 'src/engine/metadata-modules/page-layout/tools/list-page-layouts.tool';
import { ResetPageLayoutTool } from 'src/engine/metadata-modules/page-layout/tools/reset-page-layout.tool';
import { SavePageLayoutTool } from 'src/engine/metadata-modules/page-layout/tools/save-page-layout.tool';
import { DashboardPageLayoutAdapterService } from 'src/engine/metadata-modules/page-layout/tools/services/dashboard-page-layout-adapter.service';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { ViewModule } from 'src/engine/metadata-modules/view/view.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    PageLayoutModule,
    PageLayoutTabModule,
    PageLayoutWidgetModule,
    RecordPositionModule,
    ViewModule,
    WorkspaceCacheModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    DashboardPageLayoutAdapterService,
    DeletePageLayoutTool,
    GetPageLayoutTool,
    ListPageLayoutsTool,
    PageLayoutToolService,
    ResetPageLayoutTool,
    SavePageLayoutTool,
  ],
  exports: [PageLayoutToolService, DashboardPageLayoutAdapterService],
})
export class PageLayoutToolsModule {}
