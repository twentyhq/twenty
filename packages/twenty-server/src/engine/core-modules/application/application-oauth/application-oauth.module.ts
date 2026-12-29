import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppTokenEntity } from 'src/engine/core-modules/app-token/app-token.entity';
import { ApplicationAuthorizationModule } from 'src/engine/core-modules/application/application-authorization/application-authorization.module';
import { ApplicationGrantRoleModule } from 'src/engine/core-modules/application/application-grant-role/application-grant-role.module';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationModule as ApplicationCoreModule } from 'src/engine/core-modules/application/application.module';
import { ApplicationOAuthResolver } from 'src/engine/core-modules/application/application-oauth/application-oauth.resolver';
import { OAuthAuthorizeController } from 'src/engine/core-modules/application/application-oauth/controllers/oauth-authorize.controller';
import { OAuthDiscoveryController } from 'src/engine/core-modules/application/application-oauth/controllers/oauth-discovery.controller';
import { OAuthRegistrationController } from 'src/engine/core-modules/application/application-oauth/controllers/oauth-registration.controller';
import { OAuthTokenController } from 'src/engine/core-modules/application/application-oauth/controllers/oauth-token.controller';
import { OAuthClientInstallModule } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install.module';
import { OAuthUserinfoController } from 'src/engine/core-modules/application/application-oauth/controllers/oauth-userinfo.controller';
import { OAuthClientRegistrationModule } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/oauth-client-registration.module';
import { OAuthService } from 'src/engine/core-modules/application/application-oauth/oauth.service';
import { ApplicationRegistrationModule } from 'src/engine/core-modules/application/application-registration/application-registration.module';
import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { ThrottlerModule } from 'src/engine/core-modules/throttler/throttler.module';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { DomainServerConfigModule } from 'src/engine/core-modules/domain/domain-server-config/domain-server-config.module';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { OAuthClientAccessModule } from 'src/engine/permissions/application-access/oauth-client-access.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheStorageModule } from 'src/engine/workspace-cache-storage/workspace-cache-storage.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AppTokenEntity,
      ApplicationEntity,
      ApplicationRegistrationEntity,
      UserWorkspaceEntity,
    ]),
    ApplicationRegistrationModule,
    OAuthClientRegistrationModule,
    OAuthClientInstallModule,
    OAuthClientAccessModule,
    ApplicationAuthorizationModule,
    ApplicationGrantRoleModule,
    ApplicationCoreModule,
    TokenModule,
    DomainServerConfigModule,
    ThrottlerModule,
    WorkspaceCacheStorageModule,
  ],
  controllers: [
    OAuthTokenController,
    OAuthAuthorizeController,
    OAuthDiscoveryController,
    OAuthRegistrationController,
    OAuthUserinfoController,
  ],
  providers: [
    JwtAuthGuard,
    OAuthService,
    ApplicationOAuthResolver,
    provideWorkspaceScopedRepository(ApplicationEntity),
  ],
})
export class ApplicationOAuthModule {}
