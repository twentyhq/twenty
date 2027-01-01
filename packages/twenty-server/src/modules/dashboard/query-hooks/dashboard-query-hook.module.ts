import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { PageLayoutTabModule } from 'src/engine/metadata-modules/page-layout-tab/page-layout-tab.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { DashboardPageLayoutDeletionJob } from 'src/modules/dashboard/jobs/dashboard-page-layout-deletion.job';
import { DashboardPageLayoutDeletionListener } from 'src/modules/dashboard/listeners/dashboard-page-layout-deletion.listener';
import { DashboardCreateManyPreQueryHook } from 'src/modules/dashboard/query-hooks/dashboard-create-many.pre-query.hook';
import { DashboardCreateOnePreQueryHook } from 'src/modules/dashboard/query-hooks/dashboard-create-one.pre-query.hook';
import { DashboardMergeManyPreQueryHook } from 'src/modules/dashboard/query-hooks/dashboard-merge-many.pre-query.hook';
import { DashboardToPageLayoutSyncService } from 'src/modules/dashboard/services/dashboard-to-page-layout-sync.service';

@Module({
  imports: [
    ApplicationModule,
    PageLayoutModule,
    PageLayoutTabModule,
    WorkspaceCacheModule,
  ],
  providers: [
    DashboardToPageLayoutSyncService,
    DashboardCreateOnePreQueryHook,
    DashboardCreateManyPreQueryHook,
    DashboardMergeManyPreQueryHook,
    DashboardPageLayoutDeletionListener,
    DashboardPageLayoutDeletionJob,
  ],
})
export class DashboardQueryHookModule {}
