import { isNonEmptyString } from '@sniptt/guards';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequestWithGuestRole } from 'test/integration/graphql/utils/make-graphql-api-request-with-guest-role.util';
import {
  createManyDashboardsWithGraphQL,
  createTestDashboardWithGraphQL,
  deleteDashboardWithGraphQL,
  destroyDashboardWithGraphQL,
  destroyManyDashboardsWithGraphQL,
  findDashboardWithGraphQL,
} from 'test/integration/metadata/suites/dashboard/utils/dashboard-graphql.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { PageLayoutType } from 'twenty-shared/types';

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

describe('Dashboard to Page Layout sync should succeed', () => {
  describe('destroyOne dashboard', () => {
    let pageLayoutId: string;

    beforeEach(() => {
      pageLayoutId = '';
    });

    afterEach(async () => {
      if (isNonEmptyString(pageLayoutId)) {
        await destroyOnePageLayout({
          expectToFail: false,
          input: { id: pageLayoutId },
        });
        pageLayoutId = '';
      }
    });

    it('should hard delete linked page layout when dashboard is destroyed', async () => {
      const dashboard = await createTestDashboardWithGraphQL({
        title: 'Dashboard for Destroy Test',
      });

      pageLayoutId = dashboard.pageLayoutId ?? '';

      expect(isNonEmptyString(pageLayoutId)).toBe(true);

      const { data: beforeData } = await findOnePageLayout({
        expectToFail: false,
        input: { id: pageLayoutId },
      });

      expect(beforeData.getPageLayout).toBeDefined();

      await destroyDashboardWithGraphQL(dashboard.id);
      await waitForAllJobsToFinish();

      const { errors } = await findOnePageLayout({
        expectToFail: true,
        input: { id: pageLayoutId },
      });

      expect(errors).toBeDefined();

      pageLayoutId = '';
    });
  });

  describe('destroyMany dashboards', () => {
    let pageLayoutIds: string[] = [];

    beforeEach(() => {
      pageLayoutIds = [];
    });

    afterEach(async () => {
      for (const pageLayoutId of pageLayoutIds) {
        if (isNonEmptyString(pageLayoutId)) {
          await destroyOnePageLayout({
            expectToFail: false,
            input: { id: pageLayoutId },
          });
        }
      }
      pageLayoutIds = [];
    });

    it('should hard delete all linked page layouts when multiple dashboards are destroyed', async () => {
      const dashboardsData = [
        { title: 'Dashboard 1 for Destroy Many Test' },
        { title: 'Dashboard 2 for Destroy Many Test' },
      ];

      const dashboards = await createManyDashboardsWithGraphQL(dashboardsData);

      const dashboardIds = dashboards.map((d) => d.id);

      pageLayoutIds = dashboards
        .map((d) => d.pageLayoutId)
        .filter(isNonEmptyString);

      expect(pageLayoutIds.length).toBe(dashboardsData.length);

      for (const pageLayoutId of pageLayoutIds) {
        const { data } = await findOnePageLayout({
          expectToFail: false,
          input: { id: pageLayoutId },
        });

        expect(data.getPageLayout).toBeDefined();
      }

      await destroyManyDashboardsWithGraphQL({
        id: { in: dashboardIds },
      });
      await waitForAllJobsToFinish();

      for (const pageLayoutId of pageLayoutIds) {
        const { errors } = await findOnePageLayout({
          expectToFail: true,
          input: { id: pageLayoutId },
        });

        expect(errors).toBeDefined();
      }

      pageLayoutIds = [];
    });
  });
});

describe('Destroying a dashboard should keep page layouts it does not own', () => {
  it('should keep a record page layout and a layout another dashboard uses', async () => {
    const recordPageLayoutId = await createPageLayoutOfType(
      PageLayoutType.RECORD_PAGE,
    );
    const sharedPageLayoutId = await createPageLayoutOfType(
      PageLayoutType.DASHBOARD,
    );

    const regularDashboard = await createTestDashboardWithGraphQL({
      title: 'Regular dashboard',
    });
    const recordPageLayoutDashboard = await createTestDashboardWithGraphQL({
      title: 'Dashboard with a record page layout',
      pageLayoutId: recordPageLayoutId,
    });
    const sharedLayoutDashboard = await createTestDashboardWithGraphQL({
      title: 'Dashboard with a shared layout',
      pageLayoutId: sharedPageLayoutId,
    });
    const softDeletedSharedLayoutDashboard =
      await createTestDashboardWithGraphQL({
        title: 'Soft deleted dashboard with a shared layout',
        pageLayoutId: sharedPageLayoutId,
      });

    jestExpectToBeDefined(regularDashboard.pageLayoutId);

    await deleteDashboardWithGraphQL(softDeletedSharedLayoutDashboard.id);

    const destroyedDashboards = await destroyManyDashboardsWithGraphQL({
      id: {
        in: [
          regularDashboard.id,
          recordPageLayoutDashboard.id,
          sharedLayoutDashboard.id,
        ],
      },
    });

    expect(destroyedDashboards).toHaveLength(3);

    await waitForAllJobsToFinish();

    await expectPageLayoutToBeDestroyed(regularDashboard.pageLayoutId);
    await expectPageLayoutToExist(recordPageLayoutId);
    await expectPageLayoutToExist(sharedPageLayoutId);

    await destroyDashboardWithGraphQL(softDeletedSharedLayoutDashboard.id);
    await waitForAllJobsToFinish();

    await expectPageLayoutToBeDestroyed(sharedPageLayoutId);

    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: recordPageLayoutId },
    });
  });

  it('should keep the dashboard and its layout when the destroy is refused', async () => {
    const dashboard = await createTestDashboardWithGraphQL({
      title: 'Dashboard a guest cannot destroy',
    });

    jestExpectToBeDefined(dashboard.pageLayoutId);

    const response = await makeGraphqlApiRequestWithGuestRole(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'dashboard',
        gqlFields: 'id',
        recordId: dashboard.id,
      }),
    );

    expect(response.body.data?.destroyDashboard ?? null).toBeNull();
    expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

    await waitForAllJobsToFinish();

    expect((await findDashboardWithGraphQL(dashboard.id))?.id).toBe(
      dashboard.id,
    );
    await expectPageLayoutToExist(dashboard.pageLayoutId);

    await destroyDashboardWithGraphQL(dashboard.id);
  });
});
