import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { SdkClientInvalidationService } from 'src/engine/core-modules/sdk-client/sdk-client-invalidation.service';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApplicationEntity]),
    WorkspaceCacheModule,
    CoreEntityCacheModule,
  ],
  providers: [
    SdkClientInvalidationService,
    provideWorkspaceScopedRepository(ApplicationEntity),
  ],
  exports: [SdkClientInvalidationService],
})
export class SdkClientInvalidationModule {}
