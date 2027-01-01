import { PageLayoutAccessModule } from 'src/engine/metadata-modules/page-layout-access/page-layout-access.module';
import { ApplicationTranslationCatalogModule } from 'src/engine/metadata-modules/application-translation-catalog/application-translation-catalog.module';
import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutTabController } from 'src/engine/metadata-modules/page-layout-tab/controllers/page-layout-tab.controller';
import { PageLayoutTabResolver } from 'src/engine/metadata-modules/page-layout-tab/resolvers/page-layout-tab.resolver';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';
import { DashboardSyncModule } from 'src/modules/dashboard-sync/dashboard-sync.module';
import { MetadataVisibilityModule } from 'src/engine/permissions/metadata-permissions/metadata-visibility.module';

@Module({
  imports: [
    PageLayoutAccessModule,
    MetadataVisibilityModule,
    ApplicationTranslationCatalogModule,
    PermissionsModule,
    WorkspaceMigrationModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    ApplicationModule,
    DashboardSyncModule,
  ],
  controllers: [PageLayoutTabController],
  providers: [PageLayoutTabService, PageLayoutTabResolver],
  exports: [PageLayoutTabService],
})
export class PageLayoutTabModule {}
