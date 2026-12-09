import { Module } from '@nestjs/common';

import { ViewPermissionsModule } from 'src/engine/metadata-modules/view/view-permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { FrontComponentModule } from 'src/engine/metadata-modules/front-component/front-component.module';
import { FrontComponentToolsModule } from 'src/engine/metadata-modules/front-component/tools/front-component-tools.module';
import { PlaceFrontComponentTool } from 'src/engine/metadata-modules/page-layout/tools/place-front-component.tool';
import { GetPageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/get-page-layout-widget.tool';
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

@Module({
  imports: [
    FrontComponentModule,
    FrontComponentToolsModule,
    WorkspaceCacheModule,
    PageLayoutModule,
    PageLayoutTabModule,
    PageLayoutWidgetModule,
    ViewPermissionsModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    PlaceFrontComponentTool,
    ListRecordPageLayoutsTool,
    GetPageLayoutWidgetTool,
    DeletePageLayoutWidgetTool,
    UpdatePageLayoutWidgetTool,
    AddPageLayoutWidgetTool,
    AddPageLayoutTabTool,
    PageLayoutToolService,
  ],
  exports: [PageLayoutToolService],
})
export class PageLayoutToolsModule {}
