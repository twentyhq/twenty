import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutFilterResolver } from 'src/engine/metadata-modules/page-layout-filter/resolvers/page-layout-filter.resolver';
import { PageLayoutFilterService } from 'src/engine/metadata-modules/page-layout-filter/services/page-layout-filter.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';
import { DashboardSyncModule } from 'src/modules/dashboard-sync/dashboard-sync.module';

@Module({
  imports: [
    PermissionsModule,
    WorkspaceMigrationModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    ApplicationModule,
    DashboardSyncModule,
  ],
  providers: [PageLayoutFilterService, PageLayoutFilterResolver],
  exports: [PageLayoutFilterService],
})
export class PageLayoutFilterModule {}
