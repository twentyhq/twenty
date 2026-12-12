import { Module } from '@nestjs/common';

import { SearchModule } from 'src/engine/core-modules/search/search.module';
import { SearchRecordsTool } from 'src/engine/core-modules/search/tools/search-records.tool';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [
    SearchModule,
    PermissionsModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
  ],
  providers: [SearchRecordsTool],
})
export class SearchToolsModule {}
