import { Injectable } from '@nestjs/common';

import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type PageLayoutDTO } from 'src/engine/metadata-modules/page-layout/dtos/page-layout.dto';
import {
  PageLayoutException,
  PageLayoutExceptionCode,
} from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type DashboardWorkspaceEntity } from 'src/modules/dashboard/standard-objects/dashboard.workspace-entity';

export type PageLayoutWithDashboard = {
  pageLayout: PageLayoutDTO;
  dashboard: DashboardWorkspaceEntity | null;
};

// Dashboards are page layouts plus a workspace record, until they become standalone pages
@Injectable()
export class DashboardPageLayoutAdapterService {
  constructor(
    private readonly pageLayoutService: PageLayoutService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
  ) {}

  async findDashboards({
    authContext,
    pageLayoutIds,
  }: {
    authContext: WorkspaceAuthContext | undefined;
    pageLayoutIds?: string[];
  }): Promise<DashboardWorkspaceEntity[]> {
    return this.workspaceOrmManager.executeInWorkspaceContext(
      async () =>
        this.workspaceOrmManager
          .getRepository<DashboardWorkspaceEntity>('dashboard')
          .find({
            where: isDefined(pageLayoutIds)
              ? { pageLayoutId: In(pageLayoutIds) }
              : {},
            order: { position: 'ASC' },
          }),
      authContext,
    );
  }

  // Takes a page layout id, or a dashboard id for a dashboard's layout
  async findPageLayoutWithDashboardOrThrow({
    id,
    workspaceId,
    authContext,
  }: {
    id: string;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<PageLayoutWithDashboard> {
    const pageLayout = await this.findPageLayout({ id, workspaceId });

    if (isDefined(pageLayout)) {
      if (pageLayout.type !== PageLayoutType.DASHBOARD) {
        return { pageLayout, dashboard: null };
      }

      const [dashboard] = await this.findDashboards({
        authContext,
        pageLayoutIds: [pageLayout.id],
      });

      if (isDefined(dashboard)) {
        return { pageLayout, dashboard };
      }
    }

    const dashboard = await this.workspaceOrmManager.executeInWorkspaceContext(
      async () =>
        this.workspaceOrmManager
          .getRepository<DashboardWorkspaceEntity>('dashboard')
          .findOne({ where: { id } }),
      authContext,
    );

    const dashboardPageLayout = isDefined(dashboard?.pageLayoutId)
      ? await this.findPageLayout({ id: dashboard.pageLayoutId, workspaceId })
      : null;

    if (!isDefined(dashboard) || !isDefined(dashboardPageLayout)) {
      throw new PageLayoutException(
        `Page layout or dashboard "${id}" not found`,
        PageLayoutExceptionCode.PAGE_LAYOUT_NOT_FOUND,
      );
    }

    return { pageLayout: dashboardPageLayout, dashboard };
  }

  private async findPageLayout({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<PageLayoutDTO | null> {
    try {
      return await this.pageLayoutService.findByIdOrThrow({ id, workspaceId });
    } catch (error) {
      if (
        error instanceof PageLayoutException &&
        error.code === PageLayoutExceptionCode.PAGE_LAYOUT_NOT_FOUND
      ) {
        return null;
      }

      throw error;
    }
  }
}
