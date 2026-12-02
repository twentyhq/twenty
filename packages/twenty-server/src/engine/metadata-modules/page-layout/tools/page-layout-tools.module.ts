import { Module } from '@nestjs/common';

import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { PlaceFrontComponentTool } from 'src/engine/metadata-modules/page-layout/tools/place-front-component.tool';
import { ListRecordPageLayoutsTool } from 'src/engine/metadata-modules/page-layout/tools/list-record-page-layouts.tool';
import { DeletePageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/delete-page-layout-widget.tool';
import { UpdatePageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/update-page-layout-widget.tool';
import { AddPageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/add-page-layout-widget.tool';
import { AddPageLayoutTabTool } from 'src/engine/metadata-modules/page-layout/tools/add-page-layout-tab.tool';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutTabModule } from 'src/engine/metadata-modules/page-layout-tab/page-layout-tab.module';
import { PageLayoutWidgetModule } from 'src/engine/metadata-modules/page-layout-widget/page-layout-widget.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { PageLayoutToolService } from './services/page-layout-tool.service';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { GetPageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/get-page-layout-widget.tool';
import { PageLayoutWidgetToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-widget-tool.service';
import { UpdatePageLayoutWidgetViewTool } from 'src/engine/metadata-modules/page-layout/tools/update-page-layout-widget-view.tool';
import { ViewModule } from 'src/engine/metadata-modules/view/view.module';

@Module({
  imports: [
    FeatureFlagModule,
    WorkspaceCacheModule,
    PageLayoutModule,
    PageLayoutTabModule,
    PageLayoutWidgetModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    ViewModule,
  ],
  providers: [
    PlaceFrontComponentTool,
    ListRecordPageLayoutsTool,
    DeletePageLayoutWidgetTool,
    UpdatePageLayoutWidgetTool,
    AddPageLayoutWidgetTool,
    AddPageLayoutTabTool,
    GetPageLayoutWidgetTool,
    UpdatePageLayoutWidgetViewTool,
    PageLayoutToolService,
    PageLayoutWidgetToolService,
  ],
  exports: [PageLayoutToolService],
})
export class PageLayoutToolsModule {}
