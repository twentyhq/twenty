import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { BackfillOAuthApplicationLogosCommand } from 'src/database/commands/oauth-application-logo/backfill-oauth-application-logos.command';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { DomainServerConfigModule } from 'src/engine/core-modules/domain/domain-server-config/domain-server-config.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApplicationEntity]),
    ApplicationModule,
    DomainServerConfigModule,
    WorkspaceIteratorModule,
  ],
  providers: [
    BackfillOAuthApplicationLogosCommand,
    provideWorkspaceScopedRepository(ApplicationEntity),
  ],
})
export class OAuthApplicationLogoModule {}
