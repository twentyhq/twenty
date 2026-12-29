import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { DeleteUnreachableOAuthApplicationsCommand } from 'src/database/commands/oauth-application-cleanup/delete-unreachable-oauth-applications.command';
import { MoveOAuthRegistrationsToStoreCardsCommand } from 'src/database/commands/oauth-application-cleanup/move-oauth-registrations-to-store-cards.command';
import { ApplicationAuthorizationEntity } from 'src/engine/core-modules/application/application-authorization/application-authorization.entity';
import { ApplicationRegistrationModule } from 'src/engine/core-modules/application/application-registration/application-registration.module';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { UpgradeMigrationEntity } from 'src/engine/core-modules/upgrade/upgrade-migration.entity';
import { RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ApplicationAuthorizationEntity,
      ApplicationEntity,
      RoleApplicationEntity,
      UpgradeMigrationEntity,
    ]),
    ApplicationModule,
    ApplicationRegistrationModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
  ],
  providers: [
    DeleteUnreachableOAuthApplicationsCommand,
    MoveOAuthRegistrationsToStoreCardsCommand,
    provideWorkspaceScopedRepository(ApplicationEntity),
    provideWorkspaceScopedRepository(RoleApplicationEntity),
  ],
})
export class OAuthApplicationCleanupModule {}
