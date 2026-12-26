/* @license Enterprise */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { BillingModule } from 'src/engine/core-modules/billing/billing.module';
import { EnterpriseModule } from 'src/engine/core-modules/enterprise/enterprise.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { ObjectPermissionEntity } from 'src/engine/metadata-modules/object-permission/object-permission.entity';
import { RowLevelPermissionRuleEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-rule.entity';
import { RowLevelPermissionPredicateService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-predicate.service';
import { RowLevelPermissionRuleService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-rule.service';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ObjectPermissionEntity,
      RowLevelPermissionRuleEntity,
    ]),
    WorkspaceCacheModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceMigrationModule,
    BillingModule,
    ApplicationModule,
    EnterpriseModule,
  ],
  providers: [
    RowLevelPermissionPredicateService,
    RowLevelPermissionRuleService,
    provideWorkspaceScopedRepository(ObjectPermissionEntity),
    provideWorkspaceScopedRepository(RowLevelPermissionRuleEntity),
  ],
  exports: [RowLevelPermissionPredicateService, RowLevelPermissionRuleService],
})
export class RowLevelPermissionModule {}
