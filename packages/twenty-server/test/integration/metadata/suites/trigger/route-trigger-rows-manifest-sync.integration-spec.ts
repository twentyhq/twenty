import { createHash } from 'crypto';

import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { backfillDeletedTriggerRows } from 'test/integration/metadata/suites/trigger/utils/backfill-deleted-trigger-rows.util';
import { expectBackfillToRestoreTriggerRows } from 'test/integration/metadata/suites/trigger/utils/expect-backfill-to-restore-trigger-rows.util';
import { restoreLegacyTriggerColumnsForSuite } from 'test/integration/metadata/suites/trigger/utils/restore-legacy-trigger-columns-for-suite.util';
import { findTriggerRowsOfApplication } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import {
  getLogicFunctionTriggerUniversalIdentifier,
  getWorkflowTriggerUniversalIdentifier,
  type HttpRouteTriggerSettings,
  type LogicFunctionManifest,
  type WorkflowManifest,
} from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { backfillRouteTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-route-triggers.util';
import { reconcileLogicFunctionAndAgentTriggers } from 'src/database/commands/upgrade-version-command/2-77/utils/reconcile-logic-function-and-agent-triggers.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const ROUTE_FUNCTION_ID = uuidv4();
const WEBHOOK_WORKFLOW_ID = uuidv4();
const WEBHOOK_WORKFLOW_STEP_ID = uuidv4();

const HANDLER_SOURCE = `export const handler = async () => ({ ok: true });`;

const HTTP_ROUTE_TRIGGER_SETTINGS: HttpRouteTriggerSettings = {
  path: '/route-trigger-rows/orders/:id',
  httpMethod: HTTPMethod.POST,
  isAuthRequired: true,
  forwardedRequestHeaders: ['x-signature'],
};

const ROUTE_FUNCTION: LogicFunctionManifest = {
  universalIdentifier: ROUTE_FUNCTION_ID,
  name: 'on-order-request',
  handlerName: 'handler',
  sourceHandlerPath: 'src/route-trigger-rows.ts',
  builtHandlerPath: 'dist/route-trigger-rows.mjs',
  builtHandlerChecksum: createHash('sha256')
    .update(HANDLER_SOURCE)
    .digest('hex'),
  timeoutSeconds: 10,
  httpRouteTriggerSettings: HTTP_ROUTE_TRIGGER_SETTINGS,
};

const WEBHOOK_WORKFLOW: WorkflowManifest = {
  universalIdentifier: WEBHOOK_WORKFLOW_ID,
  name: 'Declared on a webhook',
  version: {
    trigger: {
      type: 'WEBHOOK',
      settings: { httpMethod: 'GET' },
      nextStepIds: [WEBHOOK_WORKFLOW_STEP_ID],
    },
    steps: [
      {
        universalIdentifier: WEBHOOK_WORKFLOW_STEP_ID,
        type: 'EMPTY',
        name: 'Finish',
        input: {},
        nextStepIds: [],
      },
    ],
  },
};

const LOGIC_FUNCTION_ROUTE_IDENTIFIER =
  getLogicFunctionTriggerUniversalIdentifier({
    applicationUniversalIdentifier: TEST_APP_ID,
    logicFunctionUniversalIdentifier: ROUTE_FUNCTION_ID,
    triggerType: 'ROUTE',
  });

const WORKFLOW_ROUTE_IDENTIFIER = getWorkflowTriggerUniversalIdentifier({
  applicationUniversalIdentifier: TEST_APP_ID,
  workflowUniversalIdentifier: WEBHOOK_WORKFLOW_ID,
  triggerType: 'ROUTE',
});

const sync = ({
  logicFunctions = [ROUTE_FUNCTION],
  workflows = [WEBHOOK_WORKFLOW],
  expectToFail = false,
}: {
  logicFunctions?: LogicFunctionManifest[];
  workflows?: WorkflowManifest[];
  expectToFail?: boolean;
} = {}) =>
  syncApplication({
    manifest: buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: { logicFunctions, workflows },
    }),
    expectToFail,
  });

const findRows = () => findTriggerRowsOfApplication(TEST_APP_ID);

const findRow = async (universalIdentifier: string) =>
  (await findRows()).find(
    (row) => row.universalIdentifier === universalIdentifier,
  );

const writeLegacyRouteColumn = (settings: object | null) =>
  globalThis.testDataSource.query(
    `UPDATE core."logicFunction" SET "httpRouteTriggerSettings" = $2::jsonb, "updatedAt" = now() WHERE "universalIdentifier" = $1`,
    [ROUTE_FUNCTION_ID, isDefined(settings) ? JSON.stringify(settings) : null],
  );

const seedLegacyRouteColumn = async (httpRouteTriggerSettings: object) => {
  await writeLegacyRouteColumn(httpRouteTriggerSettings);

  return async () => {
    await writeLegacyRouteColumn(HTTP_ROUTE_TRIGGER_SETTINGS);
  };
};

describe('route trigger rows of an application (e2e)', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing route trigger rows',
      sourcePath: 'test-route-trigger-rows',
    });
    // The file upload fails while fake timers are on
    jest.useRealTimers();

    const uploaded = await uploadApplicationFile({
      applicationUniversalIdentifier: TEST_APP_ID,
      fileFolder: 'BuiltLogicFunction',
      filePath: 'dist/route-trigger-rows.mjs',
      filename: 'route-trigger-rows.mjs',
      contentType: 'application/javascript',
      fileBuffer: Buffer.from(HANDLER_SOURCE),
    });

    expect(uploaded.errors).toBeUndefined();

    const { errors } = await sync();

    expect(errors).toBeUndefined();
  }, 180000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  }, 120000);

  it('creates the route row of a logic function and of a webhook workflow', async () => {
    expect(await findRows()).toHaveLength(2);
    expect(await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER)).toMatchObject({
      targetUniversalIdentifier: ROUTE_FUNCTION_ID,
      type: 'ROUTE',
      settings: {
        path: '/route-trigger-rows/orders/:id',
        httpMethods: ['POST'],
        isAuthRequired: true,
        forwardedRequestHeaders: ['x-signature'],
      },
      isActive: true,
      targetSettings: null,
    });
    expect(await findRow(WORKFLOW_ROUTE_IDENTIFIER)).toMatchObject({
      type: 'ROUTE',
      settings: { httpMethods: ['GET', 'POST'], isAuthRequired: false },
      isActive: true,
      targetSettings: null,
    });
  });

  // Releases up to 2.77 kept the route on its function: these commands read what they left there
  describe('the upgrade commands', () => {
    restoreLegacyTriggerColumnsForSuite();

    beforeAll(() => writeLegacyRouteColumn(HTTP_ROUTE_TRIGGER_SETTINGS));

    afterAll(() => writeLegacyRouteColumn(null));

    it('gets from the upgrade backfill the rows the engine writes', async () => {
      await expectBackfillToRestoreTriggerRows({
        findTriggerRows: findRows,
        backfill: backfillRouteTriggers,
      });
    });

    it('gets from the upgrade backfill the row of a function that does not say whether it requires authentication', async () => {
      const { path, httpMethod } = HTTP_ROUTE_TRIGGER_SETTINGS;

      const { errors } = await sync({
        logicFunctions: [
          {
            ...ROUTE_FUNCTION,
            httpRouteTriggerSettings: JSON.parse(
              JSON.stringify({ path, httpMethod }),
            ),
          },
        ],
      });

      expect(errors).toBeUndefined();
      expect(
        (await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER))?.settings,
      ).toEqual({
        path,
        httpMethods: [httpMethod],
        isAuthRequired: false,
      });

      await expectBackfillToRestoreTriggerRows({
        findTriggerRows: findRows,
        backfill: backfillRouteTriggers,
        seedLegacyStores: () => seedLegacyRouteColumn({ path, httpMethod }),
      });

      expect((await sync()).errors).toBeUndefined();
    });

    it('gets no row from the upgrade backfill for a route the engine gives no row', async () => {
      const {
        engineRows,
        backfilledRows,
        backfillResult,
        secondBackfillResult,
      } = await backfillDeletedTriggerRows({
        findTriggerRows: findRows,
        backfill: backfillRouteTriggers,
        seedLegacyStores: () =>
          seedLegacyRouteColumn({
            ...HTTP_ROUTE_TRIGGER_SETTINGS,
            path: 'route-trigger-rows/orders',
          }),
      });

      expect(backfilledRows).toEqual(
        engineRows.filter(
          ({ universalIdentifier }) =>
            universalIdentifier === WORKFLOW_ROUTE_IDENTIFIER,
        ),
      );
      expect(
        backfillResult.skippedRouteCountByReason.get(
          'UNMATCHABLE_LOGIC_FUNCTION_ROUTE',
        ),
      ).toBeGreaterThanOrEqual(1);
      expect(backfillResult.workspaceIdsOfSkippedRoutes).toContain(
        SEED_APPLE_WORKSPACE_ID,
      );
      expect(
        secondBackfillResult.insertedTriggerCountByWorkspaceId.get(
          SEED_APPLE_WORKSPACE_ID,
        ),
      ).toBe(1);
    });

    it('keeps through the 2.77 reconciliation the rows the engine wrote', async () => {
      const rowsBefore = await findRows();

      await reconcileLogicFunctionAndAgentTriggers(globalThis.testDataSource);

      expect(await findRows()).toEqual(rowsBefore);
    });

    it('gets from the 2.77 reconciliation the row of a route an older release changed', async () => {
      const rowBefore = await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER);
      const restoreLegacyRouteColumn = await seedLegacyRouteColumn({
        path: '/route-trigger-rows/invoices',
        httpMethod: HTTPMethod.GET,
        isAuthRequired: false,
      });

      try {
        await reconcileLogicFunctionAndAgentTriggers(globalThis.testDataSource);

        expect(await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER)).toMatchObject({
          id: rowBefore?.id,
          settings: {
            path: '/route-trigger-rows/invoices',
            httpMethods: ['GET'],
            isAuthRequired: false,
          },
        });
      } finally {
        await restoreLegacyRouteColumn();
        await reconcileLogicFunctionAndAgentTriggers(globalThis.testDataSource);
      }

      expect(await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER)).toMatchObject({
        id: rowBefore?.id,
        settings: rowBefore?.settings,
      });
    });
  });

  it('changes nothing when the same manifest is synced again', async () => {
    const rowsBefore = await findRows();

    const { data, errors } = await sync();

    expect(errors).toBeUndefined();
    expect(
      data.syncApplication.actions.filter(
        ({ metadataName }) => metadataName === 'trigger',
      ),
    ).toEqual([]);
    expect(await findRows()).toEqual(rowsBefore);
  });

  it('updates the row when the route of the logic function changes', async () => {
    const rowBefore = await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER);

    const { errors } = await sync({
      logicFunctions: [
        {
          ...ROUTE_FUNCTION,
          httpRouteTriggerSettings: {
            path: '/route-trigger-rows/invoices',
            httpMethod: HTTPMethod.GET,
            isAuthRequired: false,
          },
        },
      ],
    });

    expect(errors).toBeUndefined();
    expect(await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER)).toMatchObject({
      id: rowBefore?.id,
      settings: {
        path: '/route-trigger-rows/invoices',
        httpMethods: ['GET'],
        isAuthRequired: false,
      },
    });
  });

  it('refuses a route no request can match', async () => {
    const rowBefore = await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER);
    const { errors } = await sync({
      expectToFail: true,
      logicFunctions: [
        {
          ...ROUTE_FUNCTION,
          httpRouteTriggerSettings: {
            ...HTTP_ROUTE_TRIGGER_SETTINGS,
            path: 'route-trigger-rows/orders',
          },
        },
      ],
    });

    expect(errors?.[0].extensions.summary).toEqual({
      totalErrors: 1,
      trigger: 1,
    });
    expect(await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER)).toEqual(rowBefore);
  });

  it('deletes the row of a route removed from its logic function', async () => {
    const { errors } = await sync({
      logicFunctions: [
        { ...ROUTE_FUNCTION, httpRouteTriggerSettings: undefined },
      ],
    });

    expect(errors).toBeUndefined();
    expect(await findRow(LOGIC_FUNCTION_ROUTE_IDENTIFIER)).toBeUndefined();
    expect(await findRow(WORKFLOW_ROUTE_IDENTIFIER)).toBeDefined();

    expect((await sync()).errors).toBeUndefined();
  });

  it('deletes the rows of a logic function and a workflow removed from the manifest', async () => {
    const { errors } = await sync({ logicFunctions: [], workflows: [] });

    expect(errors).toBeUndefined();
    expect(await findRows()).toEqual([]);
  });
});
