import { isNonEmptyString } from '@sniptt/guards';
import {
  createManyDashboardsWithGraphQL,
  createTestDashboardWithGraphQL,
  destroyDashboardWithGraphQL,
  destroyManyDashboardsWithGraphQL,
} from 'test/integration/metadata/suites/dashboard/utils/dashboard-graphql.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { PageLayoutType } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

const TEST_SCHEMA_NAME = 'workspace_1wgvd1injqtife6y4rvfbu3h5';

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

      await expectEventually(async () => {
        const { errors } = await findOnePageLayout({
          expectToFail: true,
          input: { id: pageLayoutId },
        });

        expect(errors).toBeDefined();
      });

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

      await expectEventually(async () => {
        for (const pageLayoutId of pageLayoutIds) {
          const { errors } = await findOnePageLayout({
            expectToFail: true,
            input: { id: pageLayoutId },
          });

          expect(errors).toBeDefined();
        }
      });

      pageLayoutIds = [];
    });
  });

  describe('non-dashboard page layouts', () => {
    let recordPageLayoutId: string;

    beforeEach(async () => {
      const { data } = await createOnePageLayout({
        expectToFail: false,
        input: {
          name: 'Record page layout linked to a dashboard',
          type: PageLayoutType.RECORD_PAGE,
        },
      });

      recordPageLayoutId = data.createPageLayout.id;
    });

    afterEach(async () => {
      await destroyOnePageLayout({
        expectToFail: false,
        input: { id: recordPageLayoutId },
      });
    });

    it('should refuse to create a dashboard on a record page layout', async () => {
      await expect(
        createTestDashboardWithGraphQL({
          title: 'Dashboard on record page layout',
          pageLayoutId: recordPageLayoutId,
        }),
      ).rejects.toThrow(/dashboard page layout/);
    });

    it('should keep a record page layout when its linked dashboard is destroyed', async () => {
      const [linkedDashboard, controlDashboard] =
        await createManyDashboardsWithGraphQL([
          { title: 'Dashboard pointing to record page layout' },
          { title: 'Control dashboard' },
        ]);

      await global.testDataSource.query(
        `UPDATE "${TEST_SCHEMA_NAME}"."dashboard" SET "pageLayoutId" = $1 WHERE id = $2`,
        [recordPageLayoutId, linkedDashboard.id],
      );

      const controlPageLayoutId = controlDashboard.pageLayoutId;
      const linkedDashboardPageLayoutId = linkedDashboard.pageLayoutId;

      assertIsDefinedOrThrow(controlPageLayoutId);
      assertIsDefinedOrThrow(linkedDashboardPageLayoutId);

      await destroyManyDashboardsWithGraphQL({
        id: { in: [linkedDashboard.id, controlDashboard.id] },
      });

      await expectEventually(async () => {
        const { errors } = await findOnePageLayout({
          expectToFail: true,
          input: { id: controlPageLayoutId },
        });

        expect(errors).toBeDefined();
      });

      const { data } = await findOnePageLayout({
        expectToFail: false,
        input: { id: recordPageLayoutId },
      });

      expect(data.getPageLayout?.id).toBe(recordPageLayoutId);

      await destroyOnePageLayout({
        expectToFail: false,
        input: { id: linkedDashboardPageLayoutId },
      });
    });
  });
});
