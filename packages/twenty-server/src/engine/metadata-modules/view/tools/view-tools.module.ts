import { Module } from '@nestjs/common';

import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { CreateViewFieldsTool } from 'src/engine/metadata-modules/view-field/tools/create-view-fields.tool';
import { DeleteViewFieldTool } from 'src/engine/metadata-modules/view-field/tools/delete-view-field.tool';
import { ListViewFieldsTool } from 'src/engine/metadata-modules/view-field/tools/list-view-fields.tool';
import { UpdateViewFieldsTool } from 'src/engine/metadata-modules/view-field/tools/update-view-fields.tool';
import { ViewFieldModule } from 'src/engine/metadata-modules/view-field/view-field.module';
import { CreateViewFiltersTool } from 'src/engine/metadata-modules/view-filter/tools/create-view-filters.tool';
import { DeleteViewFilterTool } from 'src/engine/metadata-modules/view-filter/tools/delete-view-filter.tool';
import { ListViewFiltersTool } from 'src/engine/metadata-modules/view-filter/tools/list-view-filters.tool';
import { UpdateViewFilterTool } from 'src/engine/metadata-modules/view-filter/tools/update-view-filter.tool';
import { ViewFilterModule } from 'src/engine/metadata-modules/view-filter/view-filter.module';
import { CreateViewSortsTool } from 'src/engine/metadata-modules/view-sort/tools/create-view-sorts.tool';
import { DeleteViewSortTool } from 'src/engine/metadata-modules/view-sort/tools/delete-view-sort.tool';
import { ListViewSortsTool } from 'src/engine/metadata-modules/view-sort/tools/list-view-sorts.tool';
import { UpdateViewSortTool } from 'src/engine/metadata-modules/view-sort/tools/update-view-sort.tool';
import { ViewSortModule } from 'src/engine/metadata-modules/view-sort/view-sort.module';
import { CreateViewTool } from 'src/engine/metadata-modules/view/tools/create-view.tool';
import { DeleteViewTool } from 'src/engine/metadata-modules/view/tools/delete-view.tool';
import { GetViewTool } from 'src/engine/metadata-modules/view/tools/get-view.tool';
import { GetViewQueryParametersTool } from 'src/engine/metadata-modules/view/tools/get-view-query-parameters.tool';
import { ListViewsTool } from 'src/engine/metadata-modules/view/tools/list-views.tool';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';
import { UpdateViewTool } from 'src/engine/metadata-modules/view/tools/update-view.tool';
import { UpsertCompleteViewTool } from 'src/engine/metadata-modules/view/tools/upsert-complete-view.tool';
import { ViewModule } from 'src/engine/metadata-modules/view/view.module';

@Module({
  imports: [
    ViewModule,
    ViewFieldModule,
    ViewFilterModule,
    ViewSortModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [
    ViewToolIdentifierService,
    ListViewsTool,
    GetViewTool,
    GetViewQueryParametersTool,
    ListViewFieldsTool,
    ListViewFiltersTool,
    ListViewSortsTool,
    UpsertCompleteViewTool,
    CreateViewTool,
    UpdateViewTool,
    DeleteViewTool,
    DeleteViewFieldTool,
    CreateViewFieldsTool,
    UpdateViewFieldsTool,
    CreateViewFiltersTool,
    UpdateViewFilterTool,
    DeleteViewFilterTool,
    CreateViewSortsTool,
    UpdateViewSortTool,
    DeleteViewSortTool,
  ],
})
export class ViewToolsModule {}
