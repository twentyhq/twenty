import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkflowVersionEntity } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { CoreWorkflowAccessService } from 'src/engine/core-modules/workflow/services/core-workflow-access.service';
import { ItemAccessModule } from 'src/engine/permissions/metadata-permissions/item-access.module';
import { MetadataVisibilityModule } from 'src/engine/permissions/metadata-permissions/metadata-visibility.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

// Own module: the command menu and the workflow API both need it and already depend on each other.
@Module({
  imports: [
    ApplicationModule,
    TypeOrmModule.forFeature([WorkflowEntity, WorkflowVersionEntity]),
    WorkspaceCacheModule,
    ItemAccessModule,
    MetadataVisibilityModule,
  ],
  providers: [
    CoreWorkflowAccessService,
    provideWorkspaceScopedRepository(WorkflowEntity),
    provideWorkspaceScopedRepository(WorkflowVersionEntity),
  ],
  exports: [CoreWorkflowAccessService],
})
export class CoreWorkflowAccessModule {}
