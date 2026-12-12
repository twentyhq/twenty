import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import { In, Not } from 'typeorm';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PageLayoutType } from 'twenty-shared/types';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';
import type { DashboardWorkspaceEntity } from 'src/modules/dashboard/standard-objects/dashboard.workspace-entity';

@Injectable()
export class DashboardToPageLayoutSyncService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly pageLayoutService: PageLayoutService,
    private readonly pageLayoutTabService: PageLayoutTabService,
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

  public async assertPageLayoutsAreLinkableToDashboardsOrThrow({
    dashboards,
    workspaceId,
  }: {
    dashboards: Partial<
      Pick<DashboardWorkspaceEntity, 'id' | 'pageLayoutId'>
    >[];
    workspaceId: string;
  }): Promise<void> {
    const pageLayoutIds = dashboards
      .map((dashboard) => dashboard.pageLayoutId)
      .filter(isDefined);

    if (pageLayoutIds.length === 0) {
      return;
    }

    const dashboardPageLayoutIds = await this.findDashboardPageLayoutIds(
      pageLayoutIds,
      workspaceId,
    );

    const linkedPageLayoutIds = await this.findLinkedPageLayoutIds(
      pageLayoutIds,
      workspaceId,
      dashboards.map((dashboard) => dashboard.id).filter(isDefined),
    );

    const isEveryPageLayoutLinkable =
      dashboardPageLayoutIds.length === pageLayoutIds.length &&
      pageLayoutIds.every(
        (pageLayoutId) => !linkedPageLayoutIds.has(pageLayoutId),
      );

    if (!isEveryPageLayoutLinkable) {
      throw new CommonQueryRunnerException(
        'Each dashboard must use its own unlinked dashboard page layout',
        CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
        {
          userFriendlyMessage: msg`A dashboard must use its own dashboard page layout.`,
        },
      );
    }
  }

  public async destroyUnlinkedDashboardPageLayouts({
    pageLayoutIds,
    workspaceId,
  }: {
    pageLayoutIds: string[];
    workspaceId: string;
  }): Promise<void> {
    const dashboardPageLayoutIds = await this.findDashboardPageLayoutIds(
      pageLayoutIds,
      workspaceId,
    );

    if (dashboardPageLayoutIds.length === 0) {
      return;
    }

    const linkedPageLayoutIds = await this.findLinkedPageLayoutIds(
      dashboardPageLayoutIds,
      workspaceId,
    );

    await this.pageLayoutService.destroyMany({
      ids: dashboardPageLayoutIds.filter(
        (pageLayoutId) => !linkedPageLayoutIds.has(pageLayoutId),
      ),
      workspaceId,
    });
  }

  private async findDashboardPageLayoutIds(
    pageLayoutIds: string[],
    workspaceId: string,
  ): Promise<string[]> {
    const dashboardPageLayouts = await this.pageLayoutService.findBy({
      workspaceId,
      filter: { pageLayoutType: PageLayoutType.DASHBOARD },
    });

    const dashboardPageLayoutIdSet = new Set(
      dashboardPageLayouts.map((pageLayout) => pageLayout.id),
    );

    return [...new Set(pageLayoutIds)].filter((pageLayoutId) =>
      dashboardPageLayoutIdSet.has(pageLayoutId),
    );
  }

  private async findLinkedPageLayoutIds(
    pageLayoutIds: string[],
    workspaceId: string,
    dashboardIdsToIgnore: string[] = [],
  ): Promise<Set<string>> {
    const authContext = buildSystemAuthContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const dashboardRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<DashboardWorkspaceEntity>(
          'dashboard',
        );

      const linkedDashboards = await dashboardRepository.find({
        where: {
          pageLayoutId: In(pageLayoutIds),
          ...(dashboardIdsToIgnore.length > 0 && {
            id: Not(In(dashboardIdsToIgnore)),
          }),
        },
        withDeleted: true,
      });

      return new Set(
        linkedDashboards
          .map((dashboard) => dashboard.pageLayoutId)
          .filter(isDefined),
      );
    }, authContext);
  }
}
