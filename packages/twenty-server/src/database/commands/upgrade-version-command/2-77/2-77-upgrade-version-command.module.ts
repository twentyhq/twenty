import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { FillMissingRunIdentitiesCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798200000000-fill-missing-run-identities.command';
import { HideInboxThreadLastMessageSenderViewFieldsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798537010777-hide-inbox-thread-last-message-sender-view-fields.command';
import { BackfillOAuthApplicationLogosCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798548373000-backfill-oauth-application-logos.command';
import { UpdateInboxObjectLabelsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798553622962-update-inbox-object-labels.command';
import { CreateItemPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798559772553-create-item-permission-flags.command';
import { AddFunctionsToAutomationsNavigationCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798565093790-add-functions-to-automations-navigation.command';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { RoleTargetModule } from 'src/engine/metadata-modules/role-target/role-target.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApplicationEntity]),
    ApplicationModule,
    RoleTargetModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    FillMissingRunIdentitiesCommand,
    HideInboxThreadLastMessageSenderViewFieldsCommand,
    BackfillOAuthApplicationLogosCommand,
    UpdateInboxObjectLabelsCommand,
    CreateItemPermissionFlagsCommand,
    AddFunctionsToAutomationsNavigationCommand,
    provideWorkspaceScopedRepository(ApplicationEntity),
  ],
})
export class V2_77_UpgradeVersionCommandModule {}
