import { Module } from '@nestjs/common';

import { ApplicationBillingPriceModule } from 'src/engine/core-modules/application/application-billing-price/application-billing-price.module';
import { ApplicationInstallModule } from 'src/engine/core-modules/application/application-install/application-install.module';
import { MarketplaceModule } from 'src/engine/core-modules/application/application-marketplace/marketplace.module';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { GetMarketplaceApplicationTool } from 'src/engine/core-modules/application/application-tools/tools/get-marketplace-application.tool';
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
    GetMarketplaceApplicationTool,
    ListApplicationsTool,
    InstallApplicationTool,
    UninstallApplicationTool,
    UpdateApplicationVariableTool,
  ],
})
export class ApplicationToolsModule {}
