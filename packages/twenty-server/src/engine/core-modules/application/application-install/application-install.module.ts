import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationLookupModule } from 'src/engine/core-modules/application/application-lookup/application-lookup.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { ApplicationManifestModule } from 'src/engine/core-modules/application/application-manifest/application-manifest.module';
import { ApplicationPackageModule } from 'src/engine/core-modules/application/application-package/application-package.module';
import { MarketplaceModule } from 'src/engine/core-modules/application/application-marketplace/marketplace.module';
import { ApplicationInstallResolver } from 'src/engine/core-modules/application/application-install/application-install.resolver';
import { ApplicationCapabilityResolver } from 'src/engine/core-modules/application/application-install/application-capability.resolver';
import { ApplicationIframeMediaPermissionResolver } from 'src/engine/core-modules/application/application-install/application-iframe-media-permission.resolver';
import { ApplicationIframeMediaPermissionService } from 'src/engine/core-modules/application/application-install/application-iframe-media-permission.service';
import { ApplicationInstallService } from 'src/engine/core-modules/application/application-install/application-install.service';
import { InstallApplicationCommand } from 'src/engine/core-modules/application/application-install/commands/install-application.command';
import { ApplicationLifecycleJobService } from 'src/engine/core-modules/application/application-install/services/application-lifecycle-job.service';
import { ApplicationUninstallRunnerService } from 'src/engine/core-modules/application/application-install/services/application-uninstall-runner.service';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { EventLogEmitterModule } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationRunnerModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/workspace-migration-runner.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { ApplicationRegistrationLookupModule } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.module';
import { ApplicationRegistrationVersionModule } from 'src/engine/core-modules/application/application-registration-version/application-registration-version.module';
import { ApplicationRegistrationBillingPriceModule } from 'src/engine/core-modules/application/application-registration-billing-price/application-registration-billing-price.module';
import { BillingModule } from 'src/engine/core-modules/billing/billing.module';

@Module({
  imports: [
    ApplicationRegistrationBillingPriceModule,
    ApplicationRegistrationLookupModule,
    ApplicationRegistrationVersionModule,
    BillingModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    TypeOrmModule.forFeature([
      ApplicationEntity,
      ApplicationRegistrationEntity,
    ]),
    ApplicationLookupModule,
    ApplicationModule,
    ApplicationManifestModule,
    ApplicationPackageModule,
    MarketplaceModule,
    CacheLockModule,
    EventLogEmitterModule,
    MetricsModule,
    PermissionsModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationRunnerModule,
  ],
  providers: [
    ApplicationCapabilityResolver,
    ApplicationIframeMediaPermissionResolver,
    ApplicationIframeMediaPermissionService,
    ApplicationInstallResolver,
    ApplicationInstallService,
    ApplicationLifecycleJobService,
    ApplicationUninstallRunnerService,
    InstallApplicationCommand,
    provideWorkspaceScopedRepository(ApplicationEntity),
  ],
  exports: [
    ApplicationInstallService,
    ApplicationLifecycleJobService,
    ApplicationUninstallRunnerService,
  ],
})
export class ApplicationInstallModule {}
