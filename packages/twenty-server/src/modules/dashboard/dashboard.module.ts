import { Module } from '@nestjs/common';

import { ActorModule } from 'src/engine/core-modules/actor/actor.module';
import { AuthModule } from 'src/engine/core-modules/auth/auth.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheStorageModule } from 'src/engine/workspace-cache-storage/workspace-cache-storage.module';
import { ChartDataModule } from 'src/modules/dashboard/chart-data/chart-data.module';
import { DashboardController } from 'src/modules/dashboard/controllers/dashboard.controller';
import { DashboardResolver } from 'src/modules/dashboard/resolvers/dashboard.resolver';
import { DashboardDuplicationService } from 'src/modules/dashboard/services/dashboard-duplication.service';

@Module({
  imports: [
    ActorModule,
    AuthModule,
    ChartDataModule,
    PageLayoutModule,
    PermissionsModule,
    WorkspaceCacheStorageModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardDuplicationService, DashboardResolver],
  exports: [DashboardDuplicationService],
})
export class DashboardModule {}
