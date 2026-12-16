import { Module } from '@nestjs/common';

import { ApplicationGrantRoleModule } from 'src/engine/core-modules/application/application-grant-role/application-grant-role.module';
import { ApplicationBillingPriceModule } from 'src/engine/core-modules/application/application-billing-price/application-billing-price.module';
import { ApplicationInstallModule } from 'src/engine/core-modules/application/application-install/application-install.module';
import { MarketplaceModule } from 'src/engine/core-modules/application/application-marketplace/marketplace.module';
import { ApproveApplicationPermissionsTool } from 'src/engine/core-modules/application/application-tools/tools/approve-application-permissions.tool';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { InstallApplicationTool } from 'src/engine/core-modules/application/application-tools/tools/install-application.tool';
import { ListApplicationsTool } from 'src/engine/core-modules/application/application-tools/tools/list-applications.tool';
import { SearchMarketplaceTool } from 'src/engine/core-modules/application/application-tools/tools/search-marketplace.tool';
import { UninstallApplicationTool } from 'src/engine/core-modules/application/application-tools/tools/uninstall-application.tool';
import { UpdateApplicationVariableTool } from 'src/engine/core-modules/application/application-tools/tools/update-application-variable.tool';
import { ApplicationVariableEntityModule } from 'src/engine/core-modules/application/application-variable/application-variable.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { DomainServerConfigModule } from 'src/engine/core-modules/domain/domain-server-config/domain-server-config.module';
import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ApplicationModule,
    ApplicationInstallModule,
    ApplicationBillingPriceModule,
    ApplicationGrantRoleModule,
    ApplicationVariableEntityModule,
    MarketplaceModule,
    FeatureFlagModule,
    PermissionsModule,
    WorkspaceDomainsModule,
    DomainServerConfigModule,
    WorkspaceCacheModule,
  ],
  providers: [
    ApplicationToolsService,
    SearchMarketplaceTool,
    ListApplicationsTool,
    InstallApplicationTool,
    UninstallApplicationTool,
    UpdateApplicationVariableTool,
    ApproveApplicationPermissionsTool,
  ],
})
export class ApplicationToolsModule {}
