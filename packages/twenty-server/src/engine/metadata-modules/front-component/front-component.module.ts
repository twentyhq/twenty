import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { DomainServerConfigModule } from 'src/engine/core-modules/domain/domain-server-config/domain-server-config.module';
import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { JwtModule } from 'src/engine/core-modules/jwt/jwt.module';
import { SdkClientModule } from 'src/engine/core-modules/sdk-client/sdk-client.module';
import { ApplicationVariableEntityModule } from 'src/engine/core-modules/application/application-variable/application-variable.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { FlatFrontComponentModule } from 'src/engine/metadata-modules/flat-front-component/flat-front-component.module';
import { FrontComponentController } from 'src/engine/metadata-modules/front-component/controllers/front-component.controller';
import { FrontComponentRestApiExceptionFilter } from 'src/engine/metadata-modules/front-component/filters/front-component-rest-api-exception.filter';
import { FrontComponentResolver } from 'src/engine/metadata-modules/front-component/front-component.resolver';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { FrontComponentMcpAppModuleController } from 'src/engine/metadata-modules/front-component/mcp-app/controllers/front-component-mcp-app-module.controller';
import { FrontComponentMcpAppModuleTokenService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app-module-token.service';
import { FrontComponentApplicationVariablesService } from 'src/engine/metadata-modules/front-component/services/front-component-application-variables.service';
import { FrontComponentMcpAppService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';
import { ApplicationLookupModule } from 'src/engine/core-modules/application/application-lookup/application-lookup.module';
import { ApplicationRegistrationLookupModule } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.module';

@Module({
  imports: [
    ApplicationLookupModule,
    ApplicationRegistrationLookupModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceMigrationModule,
    ApplicationModule,
    ApplicationVariableEntityModule,
    TokenModule,
    PermissionsModule,
    FlatFrontComponentModule,
    WorkspaceCacheModule,
    WorkspaceDomainsModule,
    DomainServerConfigModule,
    FeatureFlagModule,
    JwtModule,
    SdkClientModule,
  ],
  controllers: [FrontComponentController, FrontComponentMcpAppModuleController],
  providers: [
    FrontComponentService,
    FrontComponentApplicationVariablesService,
    FrontComponentMcpAppService,
    FrontComponentMcpAppModuleTokenService,
    FrontComponentResolver,
    FrontComponentRestApiExceptionFilter,
  ],
  exports: [FrontComponentService, FrontComponentMcpAppService],
})
export class FrontComponentModule {}
