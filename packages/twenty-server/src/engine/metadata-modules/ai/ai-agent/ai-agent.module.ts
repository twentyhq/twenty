import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

import { AgentResolver } from './agent.resolver';
import { AgentService } from './agent.service';

import { AgentEntity } from './entities/agent.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { ApplicationLookupModule } from 'src/engine/core-modules/application/application-lookup/application-lookup.module';
import { ApplicationRegistrationLookupModule } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.module';
import { InboxChannelAccessModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-channel-access.module';
import { MetadataPublicationModule } from 'src/engine/permissions/metadata-permissions/metadata-publication.module';
import { MetadataVisibilityModule } from 'src/engine/permissions/metadata-permissions/metadata-visibility.module';

@Module({
  imports: [
    InboxChannelAccessModule,
    MetadataPublicationModule,
    MetadataVisibilityModule,
    ApplicationLookupModule,
    ApplicationRegistrationLookupModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    TypeOrmModule.forFeature([AgentEntity]),
    PermissionsModule,
    WorkspaceMigrationModule,
    ApplicationModule,
    WorkspaceCacheModule,
  ],
  providers: [
    AgentResolver,
    AgentService,
    provideWorkspaceScopedRepository(AgentEntity),
  ],
  exports: [AgentService, TypeOrmModule.forFeature([AgentEntity])],
})
export class AiAgentModule {}
