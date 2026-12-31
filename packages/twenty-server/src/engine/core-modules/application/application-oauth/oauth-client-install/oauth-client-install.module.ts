import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { ApplicationGrantRoleModule } from 'src/engine/core-modules/application/application-grant-role/application-grant-role.module';
import { OAuthClientInstallRequestEntity } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install-request.entity';
import { OAuthClientInstallResolver } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install.resolver';
import { OAuthClientInstallService } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install.service';
import { OAuthClientRegistrationModule } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/oauth-client-registration.module';
import { ApplicationRegistrationModule } from 'src/engine/core-modules/application/application-registration/application-registration.module';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OAuthClientInstallRequestEntity,
      ApplicationEntity,
    ]),
    ApplicationModule,
    ApplicationGrantRoleModule,
    ApplicationRegistrationModule,
    OAuthClientRegistrationModule,
    CacheLockModule,
    CoreEntityCacheModule,
    PermissionsModule,
  ],
  providers: [
    OAuthClientInstallService,
    OAuthClientInstallResolver,
    provideWorkspaceScopedRepository(OAuthClientInstallRequestEntity),
    provideWorkspaceScopedRepository(ApplicationEntity),
  ],
  exports: [OAuthClientInstallService],
})
export class OAuthClientInstallModule {}
