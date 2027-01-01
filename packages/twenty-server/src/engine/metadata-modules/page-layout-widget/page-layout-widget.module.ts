import { PageLayoutAccessModule } from 'src/engine/metadata-modules/page-layout-access/page-layout-access.module';
import { ApplicationTranslationCatalogModule } from 'src/engine/metadata-modules/application-translation-catalog/application-translation-catalog.module';
import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PageLayoutWidgetController } from 'src/engine/metadata-modules/page-layout-widget/controllers/page-layout-widget.controller';
import { PageLayoutWidgetResolver } from 'src/engine/metadata-modules/page-layout-widget/resolvers/page-layout-widget.resolver';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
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
  controllers: [PageLayoutWidgetController],
  providers: [PageLayoutWidgetService, PageLayoutWidgetResolver],
  exports: [PageLayoutWidgetService],
})
export class PageLayoutWidgetModule {}
