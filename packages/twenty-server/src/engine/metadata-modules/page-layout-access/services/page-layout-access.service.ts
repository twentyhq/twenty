import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined, isWidgetViewType } from 'twenty-shared/utils';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { type PageLayoutWidgetViewReference } from 'src/engine/metadata-modules/page-layout-access/types/page-layout-widget-view-reference.type';
import { type PageLayoutWriteAction } from 'src/engine/metadata-modules/page-layout-access/types/page-layout-write-action.type';
import { getPageLayoutPermissionFlag } from 'src/engine/metadata-modules/page-layout-access/utils/get-page-layout-permission-flag.util';
import { getWidgetViewReferences } from 'src/engine/metadata-modules/page-layout-access/utils/get-widget-view-references.util';
import {
  PageLayoutException,
  PageLayoutExceptionCode,
  PageLayoutExceptionMessageKey,
  generatePageLayoutExceptionMessage,
} from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { isPageType } from 'src/engine/metadata-modules/page-layout-access/utils/is-page-type.util';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type DashboardWorkspaceEntity } from 'src/modules/dashboard/standard-objects/dashboard.workspace-entity';

type PageLayoutAccessMaps = Pick<
  AllFlatEntityMaps,
  | 'flatPageLayoutMaps'
  | 'flatPageLayoutTabMaps'
  | 'flatPageLayoutWidgetMaps'
  | 'flatViewMaps'
>;

@Injectable()
export class PageLayoutAccessService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    private readonly itemAccessService: ItemAccessService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
  ) {}

  async assertCanCreateOrThrow({
    type,
    isPrivate = false,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    type: PageLayoutType;
    isPrivate?: boolean;
    authContext?: WorkspaceAuthContext;
  }): Promise<void> {
    const canCreate =
      isPrivate && isPageType(type)
        ? await this.canCreatePrivatePage(authContext)
        : await this.isGrantedByRole({ type, action: 'create', authContext });

    if (!canCreate) {
      this.throwPermissionDenied();
    }
  }

  async assertCanDeleteOrThrow({
    pageLayoutId,
    workspaceId,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    pageLayoutId: string;
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<void> {
    const { flatPageLayoutMaps } = await this.loadMaps(workspaceId);
    const pageLayout = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: pageLayoutId,
      flatEntityMaps: flatPageLayoutMaps,
    });

    if (!isDefined(pageLayout)) {
      // An unknown page gets the strictest check, then the service reports it as not found
      if (
        !(await this.isGrantedByRole({
          type: PageLayoutType.RECORD_PAGE,
          action: 'delete',
          authContext,
        }))
      ) {
        this.throwPermissionDenied();
      }

      return;
    }

    await this.assertPageLayoutsAreVisibleOrThrow({
      pageLayouts: [pageLayout],
      workspaceId,
      authContext,
    });

    const [deniedPageLayout] = await this.findDeniedPageLayouts({
      pageLayouts: [pageLayout],
      action: 'delete',
      workspaceId,
      authContext,
    });

    if (isDefined(deniedPageLayout)) {
      this.throwPermissionDenied();
    }
  }

  // Tabs, widgets and the views of widgets have no permission of their own: they follow their page
  async assertCanUpdateOrThrow({
    workspaceId,
    pageLayoutIds = [],
    pageLayoutTabIds = [],
    pageLayoutWidgetIds = [],
    viewReferences = [],
    nextType,
    nextIsPrivate,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    workspaceId: string;
    pageLayoutIds?: string[];
    pageLayoutTabIds?: string[];
    pageLayoutWidgetIds?: string[];
    viewReferences?: PageLayoutWidgetViewReference[];
    nextType?: PageLayoutType;
    nextIsPrivate?: boolean;
    authContext?: WorkspaceAuthContext;
  }): Promise<void> {
    const maps = await this.loadMaps(workspaceId);
    const newlyReferencedViewIds = this.findNewlyReferencedViewIds({
      viewReferences,
      maps,
    });
    const pageLayouts = this.findPageLayouts({
      pageLayoutIds,
      pageLayoutTabIds,
      widgets: [
        ...pageLayoutWidgetIds
          .map((widgetId) =>
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: widgetId,
              flatEntityMaps: maps.flatPageLayoutWidgetMaps,
            }),
          )
          .filter(isDefined),
        ...this.findWidgetsUsingViews({
          viewIds: newlyReferencedViewIds,
          maps,
        }),
      ],
      maps,
    });

    if (pageLayouts.length === 0) {
      await this.assertCanUpdateSomePageOrThrow(authContext);
    }

    await this.assertPageLayoutsAreVisibleOrThrow({
      pageLayouts,
      workspaceId,
      authContext,
    });

    await this.assertCanUpdatePageLayoutsOrThrow({
      pageLayouts,
      workspaceId,
      authContext,
    });

    const typesRequiringCreate = new Set(
      pageLayouts
        .filter(({ isPrivate }) => isPrivate && nextIsPrivate === false)
        .map(({ type }) => type),
    );

    if (
      isDefined(nextType) &&
      pageLayouts.some(({ type }) => type !== nextType)
    ) {
      typesRequiringCreate.add(nextType);
    }

    await Promise.all(
      [...typesRequiringCreate].map((type) =>
        this.assertCanCreateOrThrow({ type, authContext }),
      ),
    );

    await this.assertCanUpdateSharedViewsOrThrow({
      viewIds: newlyReferencedViewIds,
      workspaceId,
      maps,
      authContext,
    });
  }

  async assertCanUpdateWidgetViewOrThrow({
    widgetId,
    workspaceId,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    widgetId: string;
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<void> {
    const { flatPageLayoutWidgetMaps, flatViewMaps } =
      await this.loadMaps(workspaceId);
    const widget = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: widgetId,
      flatEntityMaps: flatPageLayoutWidgetMaps,
    });
    const viewReferences = isDefined(widget)
      ? getWidgetViewReferences([{ configuration: widget.configuration }])
      : [];
    const isViewVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId,
        metadataName: 'view',
        authContext,
      });

    await this.assertCanUpdateOrThrow({
      workspaceId,
      pageLayoutWidgetIds: [widgetId],
      // The upsert reports a hidden view as not found, a refusal here would reveal that it exists
      viewReferences: viewReferences.filter(({ viewId }) => {
        const view = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: viewId,
          flatEntityMaps: flatViewMaps,
        });

        return isDefined(view) && isViewVisibleToCaller(view);
      }),
      authContext,
    });
  }

  // A page that does not exist yet has nothing to check, but the views it reuses can belong to other pages
  async assertCanUseViewsOrThrow({
    workspaceId,
    viewReferences,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    workspaceId: string;
    viewReferences: PageLayoutWidgetViewReference[];
    authContext?: WorkspaceAuthContext;
  }): Promise<void> {
    const maps = await this.loadMaps(workspaceId);
    const viewIds = this.findNewlyReferencedViewIds({ viewReferences, maps });

    await this.assertCanUpdatePageLayoutsOrThrow({
      pageLayouts: this.findPageLayouts({
        pageLayoutIds: [],
        pageLayoutTabIds: [],
        widgets: this.findWidgetsUsingViews({ viewIds, maps }),
        maps,
      }),
      workspaceId,
      authContext,
    });
    await this.assertCanUpdateSharedViewsOrThrow({
      viewIds,
      workspaceId,
      maps,
      authContext,
    });
  }

  async canUpdateWidgetView({
    viewId,
    workspaceId,
    authContext,
  }: {
    viewId: string;
    workspaceId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<boolean> {
    try {
      await this.assertCanUpdateOrThrow({
        workspaceId,
        viewReferences: [{ viewId }],
        authContext,
      });

      return true;
    } catch (error) {
      if (
        error instanceof PermissionsException ||
        error instanceof PageLayoutException
      ) {
        return false;
      }

      throw error;
    }
  }

  private async canCreatePrivatePage(
    authContext: WorkspaceAuthContext | undefined,
  ): Promise<boolean> {
    if (!isDefined(getUserWorkspaceIdFromAuthContext(authContext))) {
      return false;
    }

    return this.settingPermissionsService.hasPermissionFlag({
      authContext,
      permissionFlag: ItemPermissionFlag.PAGE_CREATE_PRIVATE,
    });
  }

  private async assertCanUpdateSomePageOrThrow(
    authContext: WorkspaceAuthContext | undefined,
  ): Promise<void> {
    const grants = await Promise.all(
      [
        ItemPermissionFlag.PAGE_UPDATE,
        ItemPermissionFlag.RECORD_LAYOUT_UPDATE,
      ].map((permissionFlag) =>
        this.settingPermissionsService.hasPermissionFlag({
          authContext,
          permissionFlag,
        }),
      ),
    );

    if (!grants.some(Boolean)) {
      this.throwPermissionDenied();
    }
  }

  private async assertPageLayoutsAreVisibleOrThrow({
    pageLayouts,
    workspaceId,
    authContext,
  }: {
    pageLayouts: FlatPageLayout[];
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    if (!pageLayouts.some(({ isPrivate }) => isPrivate)) {
      return;
    }

    const isVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId,
        metadataName: 'pageLayout',
        authContext,
      });
    const hiddenPageLayout = pageLayouts.find(
      (pageLayout) => !isVisibleToCaller(pageLayout),
    );

    if (isDefined(hiddenPageLayout)) {
      throw new PageLayoutException(
        generatePageLayoutExceptionMessage(
          PageLayoutExceptionMessageKey.PAGE_LAYOUT_NOT_FOUND,
          hiddenPageLayout.id,
        ),
        PageLayoutExceptionCode.PAGE_LAYOUT_NOT_FOUND,
      );
    }
  }

  private async findDeniedPageLayouts({
    pageLayouts,
    action,
    workspaceId,
    authContext,
  }: {
    pageLayouts: FlatPageLayout[];
    action: 'update' | 'delete';
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<FlatPageLayout[]> {
    const isPagePermittedToCaller =
      await this.itemAccessService.buildIsPermittedToCaller({
        workspaceId,
        metadataName: 'pageLayout',
        permissionFlag:
          action === 'update'
            ? ItemPermissionFlag.PAGE_UPDATE
            : ItemPermissionFlag.PAGE_DELETE,
        authContext,
      });
    const grants = await Promise.all(
      pageLayouts.map((pageLayout) =>
        isPageType(pageLayout.type)
          ? isPagePermittedToCaller(pageLayout)
          : this.isGrantedByRole({
              type: pageLayout.type,
              action,
              authContext,
            }),
      ),
    );

    return pageLayouts.filter((_pageLayout, index) => !grants[index]);
  }

  private async assertCanUpdatePageLayoutsOrThrow({
    pageLayouts,
    workspaceId,
    authContext,
  }: {
    pageLayouts: FlatPageLayout[];
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    const pageLayoutsDeniedByRole = await this.findDeniedPageLayouts({
      pageLayouts,
      action: 'update',
      workspaceId,
      authContext,
    });

    if (pageLayoutsDeniedByRole.length === 0) {
      return;
    }

    if (
      !isDefined(authContext) ||
      pageLayoutsDeniedByRole.some(
        ({ type }) => type !== PageLayoutType.DASHBOARD,
      ) ||
      !(await this.canUpdateDashboardsOfPageLayouts({
        pageLayoutIds: pageLayoutsDeniedByRole.map(({ id }) => id),
        authContext,
      }))
    ) {
      this.throwPermissionDenied();
    }
  }

  // Several dashboards can point at the same layout, so all of them have to be updatable
  private async canUpdateDashboardsOfPageLayouts({
    pageLayoutIds,
    authContext,
  }: {
    pageLayoutIds: string[];
    authContext: WorkspaceAuthContext;
  }): Promise<boolean> {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const dashboards = await this.workspaceOrmManager
        .getRepositoryWithoutPermissionChecks<DashboardWorkspaceEntity>(
          'dashboard',
        )
        .find({
          where: pageLayoutIds.map((pageLayoutId) => ({ pageLayoutId })),
          select: ['id', 'pageLayoutId'],
          withDeleted: true,
        });
      const pageLayoutIdsWithDashboard = new Set(
        dashboards.map(({ pageLayoutId }) => pageLayoutId),
      );

      if (!pageLayoutIds.every((id) => pageLayoutIdsWithDashboard.has(id))) {
        return false;
      }

      const { permissionsPrincipals, objectIdByNameSingular } =
        getWorkspaceContext();
      const updatableDashboardIds =
        await this.recordPermissionsReadService.filterGrantedRecordIds({
          principals: permissionsPrincipals,
          objectMetadataId: objectIdByNameSingular.dashboard,
          recordIds: dashboards.map(({ id }) => id),
          operationType: 'update',
        });

      return dashboards.every(({ id }) => updatableDashboardIds.has(id));
    }, authContext);
  }

  // A view that is not made for widgets also shows up outside of the page
  private async assertCanUpdateSharedViewsOrThrow({
    viewIds,
    workspaceId,
    maps: { flatViewMaps },
    authContext,
  }: {
    viewIds: string[];
    workspaceId: string;
    maps: PageLayoutAccessMaps;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    const sharedViews = viewIds
      .map((viewId) =>
        findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: viewId,
          flatEntityMaps: flatViewMaps,
        }),
      )
      .filter(isDefined)
      .filter(
        (view) =>
          !isWidgetViewType(
            resolveEffectiveFlatEntityProperty({
              metadataName: 'view',
              flatEntity: view,
              property: 'type',
            }),
          ),
      );

    if (sharedViews.length === 0) {
      return;
    }

    const isPermittedToCaller =
      await this.itemAccessService.buildIsPermittedToCaller({
        workspaceId,
        metadataName: 'view',
        permissionFlag: ItemPermissionFlag.VIEW_UPDATE,
        authContext,
      });

    if (!sharedViews.every(isPermittedToCaller)) {
      this.throwPermissionDenied();
    }
  }

  private findNewlyReferencedViewIds({
    viewReferences,
    maps: { flatPageLayoutWidgetMaps },
  }: {
    viewReferences: PageLayoutWidgetViewReference[];
    maps: PageLayoutAccessMaps;
  }): string[] {
    return viewReferences
      .filter(({ widgetId, viewId }) => {
        const widget = isDefined(widgetId)
          ? findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: widgetId,
              flatEntityMaps: flatPageLayoutWidgetMaps,
            })
          : undefined;

        return !isDefined(widget) || this.getWidgetViewId(widget) !== viewId;
      })
      .map(({ viewId }) => viewId);
  }

  private findWidgetsUsingViews({
    viewIds,
    maps: { flatPageLayoutWidgetMaps },
  }: {
    viewIds: string[];
    maps: PageLayoutAccessMaps;
  }): FlatPageLayoutWidget[] {
    if (viewIds.length === 0) {
      return [];
    }

    return Object.values(flatPageLayoutWidgetMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((widget) => {
        const viewId = this.getWidgetViewId(widget);

        return isDefined(viewId) && viewIds.includes(viewId);
      });
  }

  private getWidgetViewId({
    configuration,
  }: Pick<FlatPageLayoutWidget, 'configuration'>): string | undefined {
    return 'viewId' in configuration && isNonEmptyString(configuration.viewId)
      ? configuration.viewId
      : undefined;
  }

  private findPageLayouts({
    pageLayoutIds,
    pageLayoutTabIds,
    widgets,
    maps: { flatPageLayoutMaps, flatPageLayoutTabMaps },
  }: {
    pageLayoutIds: string[];
    pageLayoutTabIds: string[];
    widgets: FlatPageLayoutWidget[];
    maps: PageLayoutAccessMaps;
  }): FlatPageLayout[] {
    const allPageLayoutTabIds = [
      ...pageLayoutTabIds,
      ...widgets.flatMap((widget) => [
        widget.pageLayoutTabId,
        resolveEffectiveFlatEntityProperty({
          metadataName: 'pageLayoutWidget',
          flatEntity: widget,
          property: 'pageLayoutTabId',
        }),
      ]),
    ];
    const allPageLayoutIds = [
      ...pageLayoutIds,
      ...allPageLayoutTabIds.map(
        (tabId) =>
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: tabId,
            flatEntityMaps: flatPageLayoutTabMaps,
          })?.pageLayoutId,
      ),
    ].filter(isDefined);

    return [...new Set(allPageLayoutIds)]
      .map((pageLayoutId) =>
        findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: pageLayoutId,
          flatEntityMaps: flatPageLayoutMaps,
        }),
      )
      .filter(isDefined);
  }

  private async isGrantedByRole({
    type,
    action,
    authContext,
  }: {
    type: PageLayoutType;
    action: PageLayoutWriteAction;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<boolean> {
    return this.settingPermissionsService.hasPermissionFlag({
      authContext,
      permissionFlag: getPageLayoutPermissionFlag({ type, action }),
    });
  }

  private async loadMaps(workspaceId: string): Promise<PageLayoutAccessMaps> {
    return this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
      {
        workspaceId,
        flatMapsKeys: [
          'flatPageLayoutMaps',
          'flatPageLayoutTabMaps',
          'flatPageLayoutWidgetMaps',
          'flatViewMaps',
        ],
      },
    );
  }

  private throwPermissionDenied(): never {
    throw new PermissionsException(
      PermissionsExceptionMessage.PERMISSION_DENIED,
      PermissionsExceptionCode.PERMISSION_DENIED,
    );
  }
}
