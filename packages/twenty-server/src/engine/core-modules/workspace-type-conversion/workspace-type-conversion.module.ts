import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TypeORMModule } from 'src/database/typeorm/typeorm.module';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { BillingModule } from 'src/engine/core-modules/billing/billing.module';
import { StripeModule } from 'src/engine/core-modules/billing/stripe/stripe.module';
import { EventLogEmitterModule } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.module';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkflowVersionEntity } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkspaceTypeConversionEligibilityService } from 'src/engine/core-modules/workspace-type-conversion/services/workspace-type-conversion-eligibility.service';
import { WorkspaceTypeConversionService } from 'src/engine/core-modules/workspace-type-conversion/services/workspace-type-conversion.service';
import { WorkspaceTypeConversionResolver } from 'src/engine/core-modules/workspace-type-conversion/workspace-type-conversion.resolver';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { RoleModule } from 'src/engine/metadata-modules/role/role.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WorkspaceEntity,
      UserWorkspaceEntity,
      ConnectedAccountEntity,
      WorkflowVersionEntity,
    ]),
    TypeORMModule,
    CoreEntityCacheModule,
    EventLogEmitterModule,
    BillingModule,
    StripeModule,
    ApiKeyModule,
    ApplicationModule,
    RoleModule,
    PermissionsModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    WorkspaceTypeConversionService,
    WorkspaceTypeConversionEligibilityService,
    WorkspaceTypeConversionResolver,
    provideWorkspaceScopedRepository(ConnectedAccountEntity),
    provideWorkspaceScopedRepository(WorkflowVersionEntity),
  ],
})
export class WorkspaceTypeConversionModule {}
