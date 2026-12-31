import {
  createTestDashboardWithGraphQL,
  destroyDashboardWithGraphQL,
} from 'test/integration/metadata/suites/dashboard/utils/dashboard-graphql.util';
import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { type TwentyPermissionFlag } from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { PageLayoutType } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isNonEmptyArray } from 'twenty-shared/utils';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

type PageLayoutTestCase = {
  title: string;
  canUpdateAllObjectRecords: boolean;
  permissionFlagKeys: TwentyPermissionFlag[];
  updatableTypes: PageLayoutType[];
  creatableTypes: PageLayoutType[];
};

const TESTED_TYPES = [
  PageLayoutType.DASHBOARD,
  PageLayoutType.STANDALONE_PAGE,
  PageLayoutType.RECORD_PAGE,
];

const TEST_CASES: PageLayoutTestCase[] = [
  {
    title: 'nothing',
    canUpdateAllObjectRecords: false,
    permissionFlagKeys: [],
    updatableTypes: [],
    creatableTypes: [],
  },
  {
    title: 'the update of dashboard records',
    canUpdateAllObjectRecords: true,
    permissionFlagKeys: [],
    updatableTypes: [PageLayoutType.DASHBOARD],
    creatableTypes: [],
  },
  {
    title: ItemPermissionFlag.PAGE_UPDATE,
    canUpdateAllObjectRecords: false,
    permissionFlagKeys: [ItemPermissionFlag.PAGE_UPDATE],
    updatableTypes: [PageLayoutType.DASHBOARD, PageLayoutType.STANDALONE_PAGE],
    creatableTypes: [],
  },
  {
    title: ItemPermissionFlag.PAGE_CREATE,
    canUpdateAllObjectRecords: false,
    permissionFlagKeys: [ItemPermissionFlag.PAGE_CREATE],
    updatableTypes: [],
    creatableTypes: [PageLayoutType.DASHBOARD, PageLayoutType.STANDALONE_PAGE],
  },
  {
    title: ItemPermissionFlag.RECORD_LAYOUT_UPDATE,
    canUpdateAllObjectRecords: false,
    permissionFlagKeys: [ItemPermissionFlag.RECORD_LAYOUT_UPDATE],
    updatableTypes: [PageLayoutType.RECORD_PAGE],
    creatableTypes: [PageLayoutType.RECORD_PAGE],
  },
  {
    title: PermissionFlagType.LAYOUTS,
    canUpdateAllObjectRecords: false,
    permissionFlagKeys: [PermissionFlagType.LAYOUTS],
    updatableTypes: TESTED_TYPES,
    creatableTypes: TESTED_TYPES,
  },
];

describe('Page layout permissions', () => {
  const pageLayoutIdByType = new Map<PageLayoutType, string>();
  const tabIdByType = new Map<PageLayoutType, string>();
  let dashboardId: string;
  let memberRoleId: string;

  const createLayout = async (type: PageLayoutType) => {
    const { data } = await createOnePageLayout({
      input: { name: `Permissions ${type}`, type },
      expectToFail: false,
    });

    const { data: tabData } = await createOnePageLayoutTab({
      input: {
        title: 'Tab',
        pageLayoutId: data.createPageLayout.id,
        position: 0,
      },
      expectToFail: false,
    });

    pageLayoutIdByType.set(type, data.createPageLayout.id);
    tabIdByType.set(type, tabData.createPageLayoutTab.id);
  };

  const getIdOrThrow = ({
    idByType,
    type,
  }: {
    idByType: Map<PageLayoutType, string>;
    type: PageLayoutType;
  }): string => {
    const id = idByType.get(type);

    assertIsDefinedOrThrow(id);

    return id;
  };

  const getPageLayoutId = (type: PageLayoutType) =>
    getIdOrThrow({ idByType: pageLayoutIdByType, type });

  beforeAll(async () => {
    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    for (const type of TESTED_TYPES) {
      await createLayout(type);
    }

    const dashboard = await createTestDashboardWithGraphQL({
      title: 'Permissions dashboard',
      pageLayoutId: getPageLayoutId(PageLayoutType.DASHBOARD),
    });

    dashboardId = dashboard.id;
  });

  afterAll(async () => {
    await destroyDashboardWithGraphQL(dashboardId);

    for (const type of [
      PageLayoutType.STANDALONE_PAGE,
      PageLayoutType.RECORD_PAGE,
    ]) {
      await destroyOnePageLayout({
        input: { id: getPageLayoutId(type) },
        expectToFail: false,
      });
    }
  });

  describe.each(TEST_CASES)(
    'with $title',
    ({
      canUpdateAllObjectRecords,
      permissionFlagKeys,
      updatableTypes,
      creatableTypes,
    }) => {
      let roleId: string;

      beforeAll(async () => {
        const { data } = await createOneRole({
          input: {
            label: `Page layouts ${Date.now()}`,
            canUpdateAllSettings: false,
            canReadAllObjectRecords: true,
            canUpdateAllObjectRecords,
            canSoftDeleteAllObjectRecords: false,
            canDestroyAllObjectRecords: false,
          },
          gqlFields: 'id',
          expectToFail: false,
        });

        roleId = data.createOneRole.id;

        if (isNonEmptyArray(permissionFlagKeys)) {
          await upsertPermissionFlags({
            input: { roleId, permissionFlagKeys },
            expectToFail: false,
          });
        }

        await updateWorkspaceMemberRole({
          input: {
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
            roleId,
          },
          expectToFail: false,
        });
      });

      afterAll(async () => {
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

      it.each(TESTED_TYPES)('should check the save of a %s', async (type) => {
        const isAllowed = updatableTypes.includes(type);
        const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
          input: {
            id: getPageLayoutId(type),
            name: `Saved ${type}`,
            type,
            objectMetadataId: null,
            tabs: [
              {
                id: getIdOrThrow({ idByType: tabIdByType, type }),
                title: `Tab ${type}`,
                position: 0,
                widgets: [],
              },
            ],
          },
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
          expectToFail: !isAllowed,
        });

        expect(errors?.[0]?.extensions?.code).toBe(
          isAllowed ? undefined : ErrorCode.FORBIDDEN,
        );
      });

      it.each(TESTED_TYPES)(
        'should check the creation of a %s',
        async (type) => {
          const isAllowed = creatableTypes.includes(type);
          const { data, errors } = await createOnePageLayout({
            input: { name: `Created ${type}`, type },
            token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
            expectToFail: !isAllowed,
          });

          expect(errors?.[0]?.extensions?.code).toBe(
            isAllowed ? undefined : ErrorCode.FORBIDDEN,
          );

          if (isAllowed) {
            await destroyOnePageLayout({
              input: { id: data.createPageLayout.id },
              expectToFail: false,
            });
          }
        },
      );

      if (!permissionFlagKeys.includes(PermissionFlagType.LAYOUTS)) {
        it('should refuse the deletion of a standalone page', async () => {
          const { errors } = await destroyOnePageLayout({
            input: { id: getPageLayoutId(PageLayoutType.STANDALONE_PAGE) },
            token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
            expectToFail: true,
          });

          expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
        });
      }
    },
  );
});
