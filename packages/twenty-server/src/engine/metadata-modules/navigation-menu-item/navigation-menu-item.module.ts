import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { InboxThreadRecordIdentifierService } from 'src/engine/metadata-modules/ai/ai-history/services/inbox-thread-record-identifier.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { FlatNavigationMenuItemModule } from 'src/engine/metadata-modules/flat-navigation-menu-item/flat-navigation-menu-item.module';
import { RECORD_IDENTIFIER_RESOLVERS } from 'src/engine/metadata-modules/navigation-menu-item/constants/record-identifier-resolvers.token';
import { NavigationMenuItemDeletionJob } from 'src/engine/metadata-modules/navigation-menu-item/jobs/navigation-menu-item-deletion.job';
import { NavigationMenuItemDeletionListener } from 'src/engine/metadata-modules/navigation-menu-item/listeners/navigation-menu-item-deletion.listener';
import { NavigationMenuItemResolver } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.resolver';
import { NavigationMenuItemService } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.service';
import { NavigationMenuItemAccessService } from 'src/engine/metadata-modules/navigation-menu-item/services/navigation-menu-item-access.service';
import { NavigationMenuItemDeletionService } from 'src/engine/metadata-modules/navigation-menu-item/services/navigation-menu-item-deletion.service';
import { NavigationMenuItemRecordIdentifierService } from 'src/engine/metadata-modules/navigation-menu-item/services/navigation-menu-item-record-identifier.service';
import { type RecordIdentifierResolver } from 'src/engine/metadata-modules/navigation-menu-item/types/record-identifier-resolver.type';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';
import { ApplicationTranslationCatalogModule } from 'src/engine/metadata-modules/application-translation-catalog/application-translation-catalog.module';
import { MetadataVisibilityModule } from 'src/engine/permissions/metadata-permissions/metadata-visibility.module';

@Module({
  imports: [
    AgentHistoryModule,
    ApplicationTranslationCatalogModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceCacheModule,
    WorkspaceMigrationModule,
    ApplicationModule,
    FlatNavigationMenuItemModule,
    PermissionsModule,
    MetadataVisibilityModule,
    FeatureFlagModule,
    FileModule,
  ],
  providers: [
    {
      provide: RECORD_IDENTIFIER_RESOLVERS,
      inject: [InboxThreadRecordIdentifierService],
      useFactory: (
        inboxThreadResolver: InboxThreadRecordIdentifierService,
      ): RecordIdentifierResolver[] => [inboxThreadResolver],
    },
    NavigationMenuItemService,
    NavigationMenuItemAccessService,
    NavigationMenuItemDeletionService,
    NavigationMenuItemDeletionListener,
    NavigationMenuItemDeletionJob,
    NavigationMenuItemResolver,
    NavigationMenuItemRecordIdentifierService,
  ],
  exports: [
    NavigationMenuItemService,
    NavigationMenuItemRecordIdentifierService,
  ],
})
export class NavigationMenuItemModule {}
