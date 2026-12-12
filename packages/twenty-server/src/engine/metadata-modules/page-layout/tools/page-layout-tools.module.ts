import { Module } from '@nestjs/common';

import { ViewModule } from 'src/engine/metadata-modules/view/view.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { PlaceFrontComponentTool } from 'src/engine/metadata-modules/page-layout/tools/place-front-component.tool';
import { GetPageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/get-page-layout-widget.tool';
import { ListRecordPageLayoutsTool } from 'src/engine/metadata-modules/page-layout/tools/list-record-page-layouts.tool';
import { DeletePageLayoutTabTool } from 'src/engine/metadata-modules/page-layout/tools/delete-page-layout-tab.tool';
import { DeletePageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/delete-page-layout-widget.tool';
import { ResetPageLayoutTool } from 'src/engine/metadata-modules/page-layout/tools/reset-page-layout.tool';
import { UpdatePageLayoutWidgetViewTool } from 'src/engine/metadata-modules/page-layout/tools/update-page-layout-widget-view.tool';
import { UpdatePageLayoutTabTool } from 'src/engine/metadata-modules/page-layout/tools/update-page-layout-tab.tool';
import { UpdatePageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/update-page-layout-widget.tool';
import { CreatePageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/create-page-layout-widget.tool';
import { CreatePageLayoutTabTool } from 'src/engine/metadata-modules/page-layout/tools/create-page-layout-tab.tool';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutTabModule } from 'src/engine/metadata-modules/page-layout-tab/page-layout-tab.module';
import { PageLayoutWidgetModule } from 'src/engine/metadata-modules/page-layout-widget/page-layout-widget.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { PageLayoutToolService } from './services/page-layout-tool.service';

@Module({
  imports: [
    WorkspaceCacheModule,
    PageLayoutModule,
    PageLayoutTabModule,
    PageLayoutWidgetModule,
    ViewModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    PlaceFrontComponentTool,
    ListRecordPageLayoutsTool,
    GetPageLayoutWidgetTool,
    DeletePageLayoutTabTool,
    DeletePageLayoutWidgetTool,
    ResetPageLayoutTool,
    UpdatePageLayoutTabTool,
    UpdatePageLayoutWidgetTool,
    UpdatePageLayoutWidgetViewTool,
    CreatePageLayoutWidgetTool,
    CreatePageLayoutTabTool,
    PageLayoutToolService,
  ],
  exports: [PageLayoutToolService],
})
export class PageLayoutToolsModule {}
