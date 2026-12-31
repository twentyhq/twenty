import { createCommandMenuItem } from 'test/integration/metadata/suites/command-menu-item/utils/create-command-menu-item.util';
import { deleteCommandMenuItem } from 'test/integration/metadata/suites/command-menu-item/utils/delete-command-menu-item.util';
import { findCommandMenuItems } from 'test/integration/metadata/suites/command-menu-item/utils/find-command-menu-items.util';
import { createNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/create-navigation-menu-item.util';
import { deleteNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/delete-navigation-menu-item.util';
import { findNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/find-navigation-menu-items.util';
import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { findPageLayoutTabs } from 'test/integration/metadata/suites/page-layout-tab/utils/find-page-layout-tabs.util';
import { updateOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/update-one-page-layout-tab.util';
import { createOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/create-one-page-layout-widget.util';
import { findPageLayoutWidgets } from 'test/integration/metadata/suites/page-layout-widget/utils/find-page-layout-widgets.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { findPageLayouts } from 'test/integration/metadata/suites/page-layout/utils/find-page-layouts.util';
import { updateOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { updateNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/update-navigation-menu-item.util';
import { findWorkspaceBroadcastEventOrThrow } from 'test/integration/metadata/suites/utils/find-workspace-broadcast-event-or-throw.util';
import { spyOnWorkspaceEventBroadcast } from 'test/integration/metadata/suites/utils/spy-on-workspace-event-broadcast.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import {
  NavigationMenuItemType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  WidgetType,
} from 'twenty-shared/types';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type MetadataEventEmitter } from 'src/engine/subscriptions/metadata-event/metadata-event-emitter';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const PAGE_GQL_FIELDS = 'id isPrivate';

const createPage = ({
  input,
  token,
  expectToFail = false,
}: {
  input: { name: string; type?: PageLayoutType; isPrivate?: boolean };
  token: string;
  expectToFail?: boolean;
}) =>
  createOnePageLayout({
    input: { type: PageLayoutType.STANDALONE_PAGE, ...input },
    gqlFields: PAGE_GQL_FIELDS,
    token,
    expectToFail,
  });

describe('private pages (integration)', () => {
  let memberRoleId: string;
  let roleId: string;
  let pageId: string;
  let tabId: string;

  beforeAll(async () => {
    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    const { data: roleData } = await createOneRole({
      input: {
        label: `Private pages ${Date.now()}`,
        canUpdateAllSettings: false,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    roleId = roleData.createOneRole.id;

    await upsertPermissionFlags({
      input: {
        roleId,
        permissionFlagKeys: [ItemPermissionFlag.PAGE_CREATE_PRIVATE],
      },
      expectToFail: false,
    });
    await updateWorkspaceMemberRole({
      input: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY, roleId },
      expectToFail: false,
    });

    const { data } = await createPage({
      input: { name: 'Jony private page', isPrivate: true },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    pageId = data.createPageLayout.id;

    const { data: tabData } = await createOnePageLayoutTab({
      input: { title: 'Tab', pageLayoutId: pageId, position: 0 },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: false,
    });

    tabId = tabData.createPageLayoutTab.id;

    await createOnePageLayoutWidget({
      input: {
        title: 'Widget',
        type: WidgetType.IFRAME,
        pageLayoutTabId: tabId,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row: 0,
          column: 0,
          rowSpan: 1,
          columnSpan: 1,
        },
        configuration: {
          configurationType: 'IFRAME',
          url: 'https://example.com',
        },
      },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: false,
    });
  });

  afterAll(async () => {
    await destroyOnePageLayout({
      input: { id: pageId },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: false,
    });
    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        roleId: memberRoleId,
      },
      expectToFail: false,
    });
    await deleteOneRole({
      input: { idToDelete: roleId },
      expectToFail: false,
    });
  });

  const readPage = async (token: string) => {
    const { data: pageLayouts } = await findPageLayouts({
      input: {},
      gqlFields: 'id',
      token,
      expectToFail: false,
    });
    const { data: tabs } = await findPageLayoutTabs({
      input: { pageLayoutId: pageId },
      gqlFields: 'id',
      token,
      expectToFail: false,
    });
    const { data: widgets } = await findPageLayoutWidgets({
      input: { pageLayoutTabId: tabId },
      gqlFields: 'id',
      token,
      expectToFail: false,
    });

    return {
      isListed: pageLayouts.getPageLayouts.some(({ id }) => id === pageId),
      tabCount: tabs.getPageLayoutTabs.length,
      widgetCount: widgets.getPageLayoutWidgets.length,
    };
  };

  it('shows the page, its tabs and its widgets to its creator', async () => {
    expect(await readPage(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toEqual({
      isListed: true,
      tabCount: 1,
      widgetCount: 1,
    });
  });

  it.each([
    { caller: 'an admin', getToken: () => APPLE_JANE_ADMIN_ACCESS_TOKEN },
    { caller: 'an API key', getToken: () => API_KEY_ACCESS_TOKEN },
  ])(
    'hides the page, its tabs and its widgets from $caller',
    async ({ getToken }) => {
      expect(await readPage(getToken())).toEqual({
        isListed: false,
        tabCount: 0,
        widgetCount: 0,
      });

      const { errors } = await findOnePageLayout({
        input: { id: pageId },
        gqlFields: 'id',
        token: getToken(),
        expectToFail: true,
      });

      expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.NOT_FOUND);
    },
  );

  it('refuses changes from an admin as if the page did not exist', async () => {
    const token = APPLE_JANE_ADMIN_ACCESS_TOKEN;
    const { errors: updateErrors } = await updateOnePageLayout({
      input: { id: pageId, name: 'Taken over' },
      token,
      expectToFail: true,
    });
    const { errors: tabErrors } = await updateOnePageLayoutTab({
      input: { id: tabId, title: 'Taken over' },
      token,
      expectToFail: true,
    });
    const { errors: destroyErrors } = await destroyOnePageLayout({
      input: { id: pageId },
      token,
      expectToFail: true,
    });

    for (const errors of [updateErrors, tabErrors, destroyErrors]) {
      expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.NOT_FOUND);
    }
  });

  it('lets the creator edit the page without page.update', async () => {
    const { data } = await updateOnePageLayout({
      input: { id: pageId, name: 'Renamed by Jony' },
      gqlFields: 'name',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: false,
    });

    expect(data.updatePageLayout.name).toBe('Renamed by Jony');
  });

  it('requires page.create to make the page public', async () => {
    const { errors } = await updateOnePageLayout({
      input: { id: pageId, isPrivate: false },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('requires page.create to create a public page', async () => {
    const { errors } = await createPage({
      input: { name: 'Public page' },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it.each([PageLayoutType.DASHBOARD, PageLayoutType.RECORD_PAGE])(
    'refuses a private %s',
    async (type) => {
      const { errors } = await createPage({
        input: { name: 'Private layout', type, isPrivate: true },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: true,
      });

      expect(errors?.[0]?.extensions?.code).toBe(
        ErrorCode.METADATA_VALIDATION_FAILED,
      );
    },
  );

  it('refuses a private page created by an API key', async () => {
    const { errors } = await createPage({
      input: { name: 'API key private page', isPrivate: true },
      token: API_KEY_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  describe('when a public page in the sidebar becomes private', () => {
    let publicPageId: string;
    let navigationMenuItemId: string;

    beforeAll(async () => {
      const { data } = await createPage({
        input: { name: 'Jane page' },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      publicPageId = data.createPageLayout.id;

      const { data: navigationData } = await createNavigationMenuItem({
        input: {
          type: NavigationMenuItemType.PAGE_LAYOUT,
          pageLayoutId: publicPageId,
          name: 'Jane page',
          position: 100,
        },
        gqlFields: 'id',
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: false,
      });

      navigationMenuItemId = navigationData.createNavigationMenuItem.id;
    });

    afterAll(async () => {
      await deleteNavigationMenuItem({
        input: { id: navigationMenuItemId },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: false,
      });
      await destroyOnePageLayout({
        input: { id: publicPageId },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: false,
      });
    });

    const isInSidebar = async (token: string) => {
      const { data } = await findNavigationMenuItems({
        input: undefined,
        gqlFields: 'id',
        token,
        expectToFail: false,
      });

      return data.navigationMenuItems.some(
        ({ id }) => id === navigationMenuItemId,
      );
    };

    it('removes it live and from the sidebar of everyone but its creator', async () => {
      expect(await isInSidebar(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toBe(true);

      const emitter = getAppProviderByClassName<MetadataEventEmitter>(
        'MetadataEventEmitter',
      );

      await emitter.drain();

      const broadcastSpy = spyOnWorkspaceEventBroadcast();

      await updateOnePageLayout({
        input: { id: publicPageId, isPrivate: true },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: false,
      });
      await emitter.drain();

      const findEvent = (type: 'updated' | 'deleted') =>
        findWorkspaceBroadcastEventOrThrow({
          broadcastSpy,
          entityName: 'pageLayout',
          recordId: publicPageId,
          type,
        });
      const ownerUserWorkspaceIds =
        findEvent('updated').recipientUserWorkspaceIds;

      expect(ownerUserWorkspaceIds).toHaveLength(1);
      expect(findEvent('deleted').excludedUserWorkspaceIds).toEqual(
        ownerUserWorkspaceIds,
      );

      broadcastSpy.mockRestore();

      expect(await isInSidebar(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toBe(false);
      expect(await isInSidebar(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toBe(true);
    });

    it('keeps later changes to the sidebar link between its creator and the server', async () => {
      const emitter = getAppProviderByClassName<MetadataEventEmitter>(
        'MetadataEventEmitter',
      );

      await emitter.drain();

      const broadcastSpy = spyOnWorkspaceEventBroadcast();

      await updateNavigationMenuItem({
        input: { id: navigationMenuItemId, update: { name: 'Secret name' } },
        gqlFields: 'id',
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: false,
      });
      await emitter.drain();

      expect(
        findWorkspaceBroadcastEventOrThrow({
          broadcastSpy,
          entityName: 'navigationMenuItem',
          recordId: navigationMenuItemId,
          type: 'updated',
        }).recipientUserWorkspaceIds,
      ).toHaveLength(1);

      broadcastSpy.mockRestore();
    });

    it('hides the commands that open it from everyone but its creator', async () => {
      const { data } = await createCommandMenuItem({
        input: {
          engineComponentKey: EngineComponentKey.GO_TO_WORKFLOWS,
          label: 'Open Jane page',
          pageLayoutId: publicPageId,
        },
        gqlFields: 'id',
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: false,
      });
      const commandMenuItemId = data.createCommandMenuItem.id;
      const isListed = async (token: string) => {
        const { data: listData } = await findCommandMenuItems({
          input: undefined,
          gqlFields: 'id',
          token,
          expectToFail: false,
        });

        return listData.commandMenuItems.some(
          ({ id }) => id === commandMenuItemId,
        );
      };

      expect(await isListed(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toBe(true);
      expect(await isListed(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toBe(false);

      await deleteCommandMenuItem({
        input: { id: commandMenuItemId },
        gqlFields: 'id',
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: false,
      });
    });
  });
});
