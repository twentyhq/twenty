import { ItemPermissionFlag } from 'twenty-shared/constants';
import { PageLayoutType, ViewType } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { PageLayoutAccessService } from 'src/engine/metadata-modules/page-layout-access/services/page-layout-access.service';
import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';

jest.mock(
  'src/engine/twenty-orm/storage/orm-workspace-context.storage',
  () => ({
    getWorkspaceContext: () => ({
      permissionsPrincipals: {},
      objectIdByNameSingular: { dashboard: 'dashboard-object-id' },
    }),
  }),
);

const WORKSPACE_ID = 'workspace-id';
const authContext = {
  workspace: { id: WORKSPACE_ID },
} as unknown as WorkspaceAuthContext;

const buildMaps = <TEntity extends { id: string }>(entities: TEntity[]) => ({
  byUniversalIdentifier: Object.fromEntries(
    entities.map((entity) => [entity.id, entity]),
  ),
  universalIdentifierById: Object.fromEntries(
    entities.map(({ id }) => [id, id]),
  ),
  universalIdentifiersByApplicationId: {},
});

const FLAT_ENTITY_MAPS = {
  flatPageLayoutMaps: buildMaps([
    { id: 'dashboard-layout', type: PageLayoutType.DASHBOARD },
    { id: 'other-dashboard-layout', type: PageLayoutType.DASHBOARD },
    { id: 'orphan-dashboard-layout', type: PageLayoutType.DASHBOARD },
    { id: 'standalone-layout', type: PageLayoutType.STANDALONE_PAGE },
    { id: 'record-layout', type: PageLayoutType.RECORD_PAGE },
  ]),
  flatPageLayoutTabMaps: buildMaps([
    { id: 'dashboard-tab', pageLayoutId: 'dashboard-layout' },
    { id: 'record-tab', pageLayoutId: 'record-layout' },
  ]),
  flatPageLayoutWidgetMaps: buildMaps([
    {
      id: 'dashboard-widget',
      pageLayoutTabId: 'dashboard-tab',
      configuration: { viewId: 'index-view' },
    },
    {
      id: 'record-widget',
      pageLayoutTabId: 'record-tab',
      configuration: { viewId: 'record-widget-view' },
    },
  ]),
  flatViewMaps: buildMaps([
    { id: 'index-view', type: ViewType.TABLE },
    { id: 'record-widget-view', type: ViewType.TABLE_WIDGET },
    { id: 'unused-widget-view', type: ViewType.TABLE_WIDGET },
  ]),
};

const buildService = ({
  permissionFlags = [],
  dashboards = [],
  updatableDashboardIds = [],
  canUpdateViews = false,
  canSeeViews = true,
}: {
  permissionFlags?: string[];
  dashboards?: { id: string; pageLayoutId: string }[];
  updatableDashboardIds?: string[];
  canUpdateViews?: boolean;
  canSeeViews?: boolean;
}) =>
  new PageLayoutAccessService(
    {
      hasPermissionFlag: async ({
        permissionFlag,
      }: {
        permissionFlag: string;
      }) => permissionFlags.includes(permissionFlag),
    } as never,
    {
      filterGrantedRecordIds: async () => new Set(updatableDashboardIds),
    } as never,
    {
      buildIsPermittedToCaller:
        async ({
          metadataName,
          permissionFlag,
        }: {
          metadataName: string;
          permissionFlag: string;
        }) =>
        () =>
          metadataName === 'view'
            ? canUpdateViews
            : permissionFlags.includes(permissionFlag),
    } as never,
    {
      buildIsVisibleToCaller:
        async ({ metadataName }: { metadataName: string }) =>
        () =>
          metadataName !== 'view' || canSeeViews,
    } as never,
    {
      getOrRecomputeManyOrAllFlatEntityMaps: async () => FLAT_ENTITY_MAPS,
    } as never,
    {
      executeInWorkspaceContext: (run: () => unknown) => run(),
      getRepositoryWithoutPermissionChecks: () => ({
        find: async ({ where }: { where: { pageLayoutId: string }[] }) =>
          dashboards.filter((dashboard) =>
            where.some(
              ({ pageLayoutId }) => pageLayoutId === dashboard.pageLayoutId,
            ),
          ),
      }),
    } as never,
  );

const ownDashboard = { id: 'own', pageLayoutId: 'dashboard-layout' };
const dashboardEditor = {
  dashboards: [ownDashboard],
  updatableDashboardIds: ['own'],
};

describe('PageLayoutAccessService', () => {
  describe('assertCanUpdateOrThrow', () => {
    it.each([
      ['dashboard-layout', ItemPermissionFlag.PAGE_UPDATE],
      ['standalone-layout', ItemPermissionFlag.PAGE_UPDATE],
      ['record-layout', ItemPermissionFlag.RECORD_LAYOUT_UPDATE],
    ])('should let a role update %s with %s only', async (id, flag) => {
      const update = (permissionFlags: string[]) =>
        buildService({ permissionFlags }).assertCanUpdateOrThrow({
          workspaceId: WORKSPACE_ID,
          pageLayoutIds: [id],
          authContext,
        });

      await expect(update([flag])).resolves.toBeUndefined();
      await expect(
        update(
          [
            ItemPermissionFlag.PAGE_UPDATE,
            ItemPermissionFlag.RECORD_LAYOUT_UPDATE,
          ].filter((otherFlag) => otherFlag !== flag),
        ),
      ).rejects.toThrow(PermissionsExceptionMessage.PERMISSION_DENIED);
    });

    it('should let someone who can update the dashboard save its layout', async () => {
      await expect(
        buildService(dashboardEditor).assertCanUpdateOrThrow({
          workspaceId: WORKSPACE_ID,
          pageLayoutIds: ['dashboard-layout'],
          pageLayoutWidgetIds: ['dashboard-widget'],
          viewReferences: [
            { widgetId: 'dashboard-widget', viewId: 'index-view' },
          ],
          nextType: PageLayoutType.DASHBOARD,
          authContext,
        }),
      ).resolves.toBeUndefined();
    });

    it.each([
      [
        'a layout shared with a dashboard they cannot update',
        {
          dashboards: [
            ownDashboard,
            { id: 'other', pageLayoutId: 'dashboard-layout' },
          ],
          input: { pageLayoutIds: ['dashboard-layout'] },
        },
      ],
      [
        'a dashboard layout without dashboard',
        { input: { pageLayoutIds: ['orphan-dashboard-layout'] } },
      ],
      [
        'a widget taken from a record page',
        {
          input: {
            pageLayoutIds: ['dashboard-layout'],
            pageLayoutWidgetIds: ['record-widget'],
          },
        },
      ],
      [
        'a tab of a record page',
        {
          input: {
            pageLayoutIds: ['dashboard-layout'],
            pageLayoutTabIds: ['record-tab'],
          },
        },
      ],
      [
        'a change into a record page',
        {
          input: {
            pageLayoutIds: ['dashboard-layout'],
            nextType: PageLayoutType.RECORD_PAGE,
          },
        },
      ],
      [
        'a new widget on the view of a record page widget',
        {
          input: {
            pageLayoutIds: ['dashboard-layout'],
            viewReferences: [{ viewId: 'record-widget-view' }],
          },
        },
      ],
      [
        'a new widget on an index view',
        {
          input: {
            pageLayoutIds: ['dashboard-layout'],
            viewReferences: [{ viewId: 'index-view' }],
          },
        },
      ],
      ['an unknown widget', { input: { pageLayoutWidgetIds: ['unknown'] } }],
    ])('should refuse a dashboard editor %s', async (_label, testCase) => {
      const { input, ...overrides } = {
        dashboards: dashboardEditor.dashboards,
        ...testCase,
      };

      await expect(
        buildService({
          ...dashboardEditor,
          ...overrides,
        }).assertCanUpdateOrThrow({
          workspaceId: WORKSPACE_ID,
          authContext,
          ...input,
        }),
      ).rejects.toThrow(PermissionsExceptionMessage.PERMISSION_DENIED);
    });

    it('should accept a new widget on a view made for it', async () => {
      await expect(
        buildService(dashboardEditor).assertCanUpdateOrThrow({
          workspaceId: WORKSPACE_ID,
          pageLayoutIds: ['dashboard-layout'],
          viewReferences: [{ viewId: 'unused-widget-view' }],
          authContext,
        }),
      ).resolves.toBeUndefined();
    });
  });

  describe('assertCanUpdateWidgetViewOrThrow', () => {
    it.each([[true], [false]])(
      'should need the permission on an index view shown in a widget (%s)',
      async (canUpdateViews) => {
        const result = buildService({
          ...dashboardEditor,
          canUpdateViews,
        }).assertCanUpdateWidgetViewOrThrow({
          widgetId: 'dashboard-widget',
          workspaceId: WORKSPACE_ID,
          authContext,
        });

        await (canUpdateViews
          ? expect(result).resolves.toBeUndefined()
          : expect(result).rejects.toThrow(
              PermissionsExceptionMessage.PERMISSION_DENIED,
            ));
      },
    );
  });

  describe('assertCanUpdateWidgetViewOrThrow with a hidden view', () => {
    it('should leave it to the upsert to report the view as not found', async () => {
      await expect(
        buildService({
          ...dashboardEditor,
          canSeeViews: false,
        }).assertCanUpdateWidgetViewOrThrow({
          widgetId: 'dashboard-widget',
          workspaceId: WORKSPACE_ID,
          authContext,
        }),
      ).resolves.toBeUndefined();
    });

    it('should still need access to the page', async () => {
      await expect(
        buildService({ canSeeViews: false }).assertCanUpdateWidgetViewOrThrow({
          widgetId: 'dashboard-widget',
          workspaceId: WORKSPACE_ID,
          authContext,
        }),
      ).rejects.toThrow(PermissionsExceptionMessage.PERMISSION_DENIED);
    });
  });

  describe('assertCanUseViewsOrThrow', () => {
    it.each([
      ['unused-widget-view', [], true],
      ['record-widget-view', [], false],
      ['record-widget-view', [ItemPermissionFlag.PAGE_UPDATE], false],
      ['record-widget-view', [ItemPermissionFlag.RECORD_LAYOUT_UPDATE], true],
      ['index-view', [ItemPermissionFlag.PAGE_UPDATE], false],
    ])(
      'should check a new page reusing %s with %j (allowed: %s)',
      async (viewId, permissionFlags, isAllowed) => {
        const result = buildService({
          permissionFlags,
        }).assertCanUseViewsOrThrow({
          workspaceId: WORKSPACE_ID,
          viewReferences: [{ viewId }],
          authContext,
        });

        await (isAllowed
          ? expect(result).resolves.toBeUndefined()
          : expect(result).rejects.toThrow(
              PermissionsExceptionMessage.PERMISSION_DENIED,
            ));
      },
    );
  });

  describe('assertCanDeleteOrThrow', () => {
    it('should not let a dashboard update delete the layout', async () => {
      await expect(
        buildService(dashboardEditor).assertCanDeleteOrThrow({
          pageLayoutId: 'dashboard-layout',
          workspaceId: WORKSPACE_ID,
          authContext,
        }),
      ).rejects.toThrow(PermissionsExceptionMessage.PERMISSION_DENIED);
    });
  });
});
