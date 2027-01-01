import { PageLayoutAccessModule } from 'src/engine/metadata-modules/page-layout-access/page-layout-access.module';
import { Module } from '@nestjs/common';

import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { DeleteViewTool } from 'src/engine/metadata-modules/view/tools/delete-view.tool';
import { GetViewTool } from 'src/engine/metadata-modules/view/tools/get-view.tool';
import { GetViewQueryParametersTool } from 'src/engine/metadata-modules/view/tools/get-view-query-parameters.tool';
import { ListViewsTool } from 'src/engine/metadata-modules/view/tools/list-views.tool';
import { SaveViewTool } from 'src/engine/metadata-modules/view/tools/save-view.tool';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';
import { ViewToolOutputService } from 'src/engine/metadata-modules/view/tools/services/view-tool-output.service';
import { ViewModule } from 'src/engine/metadata-modules/view/view.module';

@Module({
  imports: [
    PageLayoutAccessModule,
    ViewModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    ViewToolIdentifierService,
    ViewToolOutputService,
    ListViewsTool,
    GetViewTool,
    GetViewQueryParametersTool,
    SaveViewTool,
    DeleteViewTool,
  ],
})
export class ViewToolsModule {}
