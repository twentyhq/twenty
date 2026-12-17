import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequestWithMemberRole } from 'test/integration/graphql/utils/make-graphql-api-request-with-member-role.util';
import {
  createManyDashboardsWithGraphQL,
  createTestDashboardWithGraphQL,
  deleteDashboardWithGraphQL,
  destroyDashboardWithGraphQL,
  destroyManyDashboardsWithGraphQL,
  findDashboardWithGraphQL,
} from 'test/integration/metadata/suites/dashboard/utils/dashboard-graphql.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { setObjectRecordsPermissions } from 'test/integration/metadata/suites/object-permission/utils/set-object-records-permissions.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { PageLayoutType } from 'twenty-shared/types';

const SHARED_LAYOUT_TEST_CASES: EachTestingContext<{
  isOtherDashboardSoftDeleted: boolean;
}>[] = [
  {
    title: 'another dashboard uses',
    context: { isOtherDashboardSoftDeleted: false },
  },
  {
    title: 'a soft deleted dashboard uses',
    context: { isOtherDashboardSoftDeleted: true },
  },
];

const expectPageLayoutToExist = async (id: string) => {
  const { data, errors } = await findOnePageLayout({
    expectToFail: false,
    input: { id },
  });

  expect(errors).toBeUndefined();
  expect(data.getPageLayout?.id).toBe(id);
};

const expectPageLayoutToBeDestroyed = async (id: string) => {
  const { errors } = await findOnePageLayout({
    expectToFail: true,
    input: { id },
  });

  expect(errors).toBeDefined();
};

const createPageLayoutOfType = async (type: PageLayoutType) => {
  const { data } = await createOnePageLayout({
    expectToFail: false,
    input: { name: 'Page layout set on a dashboard', type },
  });

  return data.createPageLayout.id;
};

// Destroying a regular dashboard in the same batch proves the cleanup ran before asserting what it kept
const destroyDashboardAlongsideRegularOne = async (dashboardId: string) => {
  const regularDashboard = await createTestDashboardWithGraphQL({
    title: 'Regular dashboard',
  });

  jestExpectToBeDefined(regularDashboard.pageLayoutId);

  await destroyManyDashboardsWithGraphQL({
    id: { in: [dashboardId, regularDashboard.id] },
  });
  await waitForAllJobsToFinish();

  await expectPageLayoutToBeDestroyed(regularDashboard.pageLayoutId);
};

describe('Destroying a dashboard should keep page layouts it does not own', () => {
  it('should keep a record page layout', async () => {
    const pageLayoutId = await createPageLayoutOfType(
      PageLayoutType.RECORD_PAGE,
    );
    const dashboard = await createTestDashboardWithGraphQL({
      title: 'Dashboard with a record page layout',
      pageLayoutId,
    });

    await destroyDashboardAlongsideRegularOne(dashboard.id);

    expect(await findDashboardWithGraphQL(dashboard.id)).toBeNull();
    await expectPageLayoutToExist(pageLayoutId);

    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: pageLayoutId },
    });
  });

  it.each(eachTestingContextFilter(SHARED_LAYOUT_TEST_CASES))(
    'should keep a layout $title until that dashboard is destroyed',
    async ({ context: { isOtherDashboardSoftDeleted } }) => {
      const pageLayoutId = await createPageLayoutOfType(
        PageLayoutType.DASHBOARD,
      );
      const [dashboard, otherDashboard] = await createManyDashboardsWithGraphQL(
        [
          { title: 'Dashboard to destroy', pageLayoutId },
          { title: 'Other dashboard', pageLayoutId },
        ],
      );

      if (isOtherDashboardSoftDeleted) {
        await deleteDashboardWithGraphQL(otherDashboard.id);
      }

      await destroyDashboardAlongsideRegularOne(dashboard.id);
      await expectPageLayoutToExist(pageLayoutId);

      await destroyDashboardWithGraphQL(otherDashboard.id);
      await waitForAllJobsToFinish();
      await expectPageLayoutToBeDestroyed(pageLayoutId);
    },
  );
});

describe('A refused dashboard destroy should keep the page layout', () => {
  let dashboardObjectMetadataId: string;
  let memberRoleId: string;
  let dashboardId: string;
  let pageLayoutId: string;

  const setMemberCanDestroyDashboards = (canDestroyObjectRecords: boolean) =>
    setObjectRecordsPermissions({
      roleId: memberRoleId,
      objectPermission: {
        objectMetadataId: dashboardObjectMetadataId,
        canReadObjectRecords: true,
        canUpdateObjectRecords: true,
        canSoftDeleteObjectRecords: true,
        canDestroyObjectRecords,
      },
    });

  beforeAll(async () => {
    const { objects } = await findManyObjectMetadata({
      expectToFail: false,
      input: { filter: {}, paging: { first: 100 } },
      gqlFields: 'id nameSingular',
    });
    const dashboardObject = objects.find(
      (object) => object.nameSingular === 'dashboard',
    );

    jestExpectToBeDefined(dashboardObject);

    dashboardObjectMetadataId = dashboardObject.id;
    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    const dashboard = await createTestDashboardWithGraphQL({
      title: 'Dashboard a member cannot destroy',
    });

    jestExpectToBeDefined(dashboard.pageLayoutId);

    dashboardId = dashboard.id;
    pageLayoutId = dashboard.pageLayoutId;

    await setMemberCanDestroyDashboards(false);
  });

  afterAll(async () => {
    await setMemberCanDestroyDashboards(true);
    await destroyDashboardWithGraphQL(dashboardId);
  });

  it('should keep the dashboard and its layout when the role cannot destroy dashboards', async () => {
    const response = await makeGraphqlApiRequestWithMemberRole(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'dashboard',
        gqlFields: 'id',
        recordId: dashboardId,
      }),
    );

    expect(response.body.data?.destroyDashboard ?? null).toBeNull();
    expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

    await waitForAllJobsToFinish();

    expect((await findDashboardWithGraphQL(dashboardId))?.id).toBe(dashboardId);
    await expectPageLayoutToExist(pageLayoutId);
  });
});
