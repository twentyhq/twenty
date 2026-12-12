import { Module } from '@nestjs/common';

import { PageLayoutTabModule } from 'src/engine/metadata-modules/page-layout-tab/page-layout-tab.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { DashboardPageLayoutCleanupListener } from 'src/modules/dashboard/listeners/dashboard-page-layout-cleanup.listener';
import { DashboardCreateManyPreQueryHook } from 'src/modules/dashboard/query-hooks/dashboard-create-many.pre-query.hook';
import { DashboardCreateOnePreQueryHook } from 'src/modules/dashboard/query-hooks/dashboard-create-one.pre-query.hook';
import { DashboardMergeManyPreQueryHook } from 'src/modules/dashboard/query-hooks/dashboard-merge-many.pre-query.hook';
import { DashboardToPageLayoutSyncService } from 'src/modules/dashboard/services/dashboard-to-page-layout-sync.service';

@Module({
  imports: [PageLayoutModule, PageLayoutTabModule],
  providers: [
    DashboardToPageLayoutSyncService,
    DashboardCreateOnePreQueryHook,
    DashboardCreateManyPreQueryHook,
    DashboardMergeManyPreQueryHook,
    DashboardPageLayoutCleanupListener,
  ],
})
export class DashboardQueryHookModule {}
