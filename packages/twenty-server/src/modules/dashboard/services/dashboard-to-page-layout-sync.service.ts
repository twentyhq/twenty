import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { In } from 'typeorm';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PageLayoutType } from 'twenty-shared/types';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';
import type { DashboardWorkspaceEntity } from 'src/modules/dashboard/standard-objects/dashboard.workspace-entity';
import { findDashboardPageLayoutIdsToDestroy } from 'src/modules/dashboard/utils/find-dashboard-page-layout-ids-to-destroy.util';

@Injectable()
export class DashboardToPageLayoutSyncService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly pageLayoutService: PageLayoutService,
    private readonly pageLayoutTabService: PageLayoutTabService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  public async createPageLayoutForDashboard({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<string> {
    const pageLayout = await this.pageLayoutService.create({
      createPageLayoutInput: {
        type: PageLayoutType.DASHBOARD,
        objectMetadataId: null,
        name: 'Dashboard Layout',
      },
      workspaceId,
    });

    await this.pageLayoutTabService.create({
      createPageLayoutTabInput: {
        title: i18nLabel(
          msg({ message: `Tab 1`, context: 'pageLayoutTab.title' }),
        ),
        pageLayoutId: pageLayout.id,
      },
      workspaceId,
    });

    return pageLayout.id;
  }

  public async destroyPageLayoutsOfDestroyedDashboards({
    pageLayoutIds,
    workspaceId,
  }: {
    pageLayoutIds: string[];
    workspaceId: string;
  }): Promise<void> {
    const { flatPageLayoutMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutMaps'],
        },
      );

    const remainingDashboards =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<DashboardWorkspaceEntity>(
              'dashboard',
            )
            .find({
              select: ['id', 'pageLayoutId'],
              where: { pageLayoutId: In(pageLayoutIds) },
              withDeleted: true,
            }),
        buildSystemAuthContext(workspaceId),
      );

    await this.pageLayoutService.destroyMany({
      ids: findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds,
        flatPageLayoutMaps,
        remainingDashboards,
      }),
      workspaceId,
    });
  }
}
