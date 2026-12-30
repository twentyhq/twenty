import { createHash } from 'crypto';

import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { backfillDeletedTriggerRows } from 'test/integration/metadata/suites/trigger/utils/backfill-deleted-trigger-rows.util';
import { expectBackfillToRestoreTriggerRows } from 'test/integration/metadata/suites/trigger/utils/expect-backfill-to-restore-trigger-rows.util';
import { restoreLegacyTriggerColumnsForSuite } from 'test/integration/metadata/suites/trigger/utils/restore-legacy-trigger-columns-for-suite.util';
import { findTriggerRowsOfApplication } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  type AgentManifest,
  type EventManifest,
  getAgentTriggerUniversalIdentifier,
  getLogicFunctionTriggerUniversalIdentifier,
  type LogicFunctionManifest,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { HTTPMethod } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { backfillLogicFunctionAndAgentTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-logic-function-and-agent-triggers.util';
import { ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798388197578-reconcile-logic-function-and-agent-triggers';
import { reconcileLogicFunctionAndAgentTriggers } from 'src/database/commands/upgrade-version-command/2-77/utils/reconcile-logic-function-and-agent-triggers.util';
import { type ApplicationManifestMigrationService } from 'src/engine/core-modules/application/application-manifest/application-manifest-migration.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const MESSAGE_ADDED_EVENT_ID = uuidv4();
const SCHEDULED_FUNCTION_ID = uuidv4();
const ON_MESSAGE_ADDED_FUNCTION_ID = uuidv4();
const AGENT_ID = uuidv4();
const AGENT_TRIGGER_ID = uuidv4();
const ON_GADGET_CREATED_FUNCTION_ID = uuidv4();
const PRE_INSTALL_FUNCTION_ID = uuidv4();
const CUSTOM_OBJECT_NAME_SINGULAR = 'triggerRowGadget';

const MESSAGE_ADDED_EVENT: EventManifest = {
  universalIdentifier: MESSAGE_ADDED_EVENT_ID,
  name: 'messageAdded',
  label: 'Message added',
  schema: { type: 'object', properties: { text: { type: 'string' } } },
};

const HANDLER_SOURCE = `export const handler = async () => ({ ok: true });`;

const buildLogicFunction = (
  universalIdentifier: string,
  name: string,
): LogicFunctionManifest => ({
  universalIdentifier,
  name,
  handlerName: 'handler',
  sourceHandlerPath: 'src/trigger-rows.ts',
  builtHandlerPath: 'dist/trigger-rows.mjs',
  builtHandlerChecksum: createHash('sha256')
    .update(HANDLER_SOURCE)
    .digest('hex'),
  timeoutSeconds: 10,
});

const SCHEDULED_FUNCTION: LogicFunctionManifest = {
  ...buildLogicFunction(SCHEDULED_FUNCTION_ID, 'scheduled-and-on-company'),
  cronTriggerSettings: { pattern: '0 9 * * 1' },
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      STANDARD_OBJECTS.company.fields.name.universalIdentifier,
    ],
    condition: 'employees > 100',
  },
};

const ON_MESSAGE_ADDED_FUNCTION: LogicFunctionManifest = {
  ...buildLogicFunction(ON_MESSAGE_ADDED_FUNCTION_ID, 'on-message-added'),
  eventTriggerSettings: {
    on: 'appEvent',
    eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
  },
};

const AGENT: AgentManifest = {
  universalIdentifier: AGENT_ID,
  name: 'reply-assistant',
  label: 'Reply assistant',
  prompt: 'Reply to new messages.',
  triggers: [
    {
      universalIdentifier: AGENT_TRIGGER_ID,
      type: 'EVENT',
      settings: {
        on: 'appEvent',
        eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
      },
      instructions: 'Reply to this message',
    },
  ],
};

const logicFunctionTriggerIdentifier = ({
  logicFunctionUniversalIdentifier,
  triggerType,
}: {
  logicFunctionUniversalIdentifier: string;
  triggerType: 'CRON' | 'DATABASE_EVENT' | 'APP_EVENT';
}) =>
  getLogicFunctionTriggerUniversalIdentifier({
    applicationUniversalIdentifier: TEST_APP_ID,
    logicFunctionUniversalIdentifier,
    triggerType,
  });

const sync = ({
  logicFunctions,
  agents = [AGENT],
  expectToFail,
}: {
  logicFunctions: LogicFunctionManifest[];
  agents?: AgentManifest[];
  expectToFail?: boolean;
}) =>
  syncApplication({
    manifest: buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: { events: [MESSAGE_ADDED_EVENT], logicFunctions, agents },
    }),
    expectToFail,
  });

const findRows = () => findTriggerRowsOfApplication(TEST_APP_ID);

const toNullableJson = (value: object | null) =>
  isDefined(value) ? JSON.stringify(value) : null;

const seedLegacyTriggerColumns = async ({
  logicFunctionColumns,
  agentTriggers,
}: {
  logicFunctionColumns?: {
    cronTriggerSettings?: object;
    databaseEventTriggerSettings?: object;
  };
  agentTriggers?: object[];
}) => {
  const [storedLogicFunction] = await globalThis.testDataSource.query(
    `SELECT "cronTriggerSettings", "databaseEventTriggerSettings" FROM core."logicFunction"
     WHERE "universalIdentifier" = $1`,
    [SCHEDULED_FUNCTION_ID],
  );
  const [storedAgent] = await globalThis.testDataSource.query(
    `SELECT triggers FROM core."agent" WHERE "universalIdentifier" = $1`,
    [AGENT_ID],
  );
  const writeColumns = async (
    logicFunction: {
      cronTriggerSettings: object | null;
      databaseEventTriggerSettings: object | null;
    },
    triggers: object[],
  ) => {
    await globalThis.testDataSource.query(
      `UPDATE core."logicFunction"
       SET "cronTriggerSettings" = $2::jsonb, "databaseEventTriggerSettings" = $3::jsonb
       WHERE "universalIdentifier" = $1`,
      [
        SCHEDULED_FUNCTION_ID,
        toNullableJson(logicFunction.cronTriggerSettings),
        toNullableJson(logicFunction.databaseEventTriggerSettings),
      ],
    );
    await globalThis.testDataSource.query(
      `UPDATE core."agent" SET triggers = $2::jsonb WHERE "universalIdentifier" = $1`,
      [AGENT_ID, JSON.stringify(triggers)],
    );
  };

  await writeColumns(
    { ...storedLogicFunction, ...logicFunctionColumns },
    agentTriggers ?? storedAgent.triggers,
  );

  return () => writeColumns(storedLogicFunction, storedAgent.triggers);
};

const writeAppEventTriggerColumn = (settings: object | null) =>
  globalThis.testDataSource.query(
    `UPDATE core."logicFunction" SET "appEventTriggerSettings" = $2::jsonb WHERE "universalIdentifier" = $1`,
    [ON_MESSAGE_ADDED_FUNCTION_ID, toNullableJson(settings)],
  );

const findRowSummaries = async () =>
  (await findRows()).map(({ universalIdentifier, type }) => ({
    universalIdentifier,
    type,
  }));

describe('trigger rows of an application (e2e)', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing trigger rows',
      sourcePath: 'test-trigger-rows',
    });
    // The file upload fails while fake timers are on
    jest.useRealTimers();

    const uploaded = await uploadApplicationFile({
      applicationUniversalIdentifier: TEST_APP_ID,
      fileFolder: 'BuiltLogicFunction',
      filePath: 'dist/trigger-rows.mjs',
      filename: 'trigger-rows.mjs',
      contentType: 'application/javascript',
      fileBuffer: Buffer.from(HANDLER_SOURCE),
    });

    expect(uploaded.errors).toBeUndefined();

    const { errors } = await sync({
      logicFunctions: [SCHEDULED_FUNCTION, ON_MESSAGE_ADDED_FUNCTION],
    });

    expect(errors).toBeUndefined();
  }, 180000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  }, 120000);

  it('creates one row per trigger of the logic functions and agents', async () => {
    const [company] = await globalThis.testDataSource.query(
      `SELECT "objectMetadata".id, "fieldMetadata".id AS "nameFieldMetadataId"
       FROM core."objectMetadata" "objectMetadata"
       JOIN core."application" application ON application."workspaceId" = "objectMetadata"."workspaceId"
       JOIN core."fieldMetadata" "fieldMetadata"
         ON "fieldMetadata"."objectMetadataId" = "objectMetadata".id AND "fieldMetadata".name = 'name'
       WHERE application."universalIdentifier" = $1 AND "objectMetadata"."nameSingular" = 'company'`,
      [TEST_APP_ID],
    );

    expect(
      (await findRows()).sort((first, second) =>
        first.universalIdentifier.localeCompare(second.universalIdentifier),
      ),
    ).toMatchObject(
      [
        {
          universalIdentifier: logicFunctionTriggerIdentifier({
            logicFunctionUniversalIdentifier: SCHEDULED_FUNCTION_ID,
            triggerType: 'CRON',
          }),
          targetUniversalIdentifier: SCHEDULED_FUNCTION_ID,
          type: 'CRON',
          settings: { pattern: '0 9 * * 1' },
          isActive: true,
          targetSettings: null,
        },
        {
          universalIdentifier: logicFunctionTriggerIdentifier({
            logicFunctionUniversalIdentifier: SCHEDULED_FUNCTION_ID,
            triggerType: 'DATABASE_EVENT',
          }),
          targetUniversalIdentifier: SCHEDULED_FUNCTION_ID,
          type: 'DATABASE_EVENT',
          settings: {
            objectMetadataId: company.id,
            action: 'updated',
            watchedFieldMetadataIds: [company.nameFieldMetadataId],
            conditionTree: expect.objectContaining({ type: 'COMPARISON' }),
          },
          isActive: true,
          targetSettings: null,
        },
        {
          universalIdentifier: logicFunctionTriggerIdentifier({
            logicFunctionUniversalIdentifier: ON_MESSAGE_ADDED_FUNCTION_ID,
            triggerType: 'APP_EVENT',
          }),
          targetUniversalIdentifier: ON_MESSAGE_ADDED_FUNCTION_ID,
          type: 'APP_EVENT',
          settings: { eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID },
          isActive: true,
          targetSettings: null,
        },
        {
          universalIdentifier: AGENT_TRIGGER_ID,
          targetUniversalIdentifier: AGENT_ID,
          type: 'APP_EVENT',
          settings: { eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID },
          isActive: true,
          targetSettings: { instructions: 'Reply to this message' },
        },
      ].sort((first, second) =>
        first.universalIdentifier.localeCompare(second.universalIdentifier),
      ),
    );
    expect(await findRows()).toHaveLength(4);
  });

  // Releases up to 2.77 kept triggers on their target: these commands read what they left there
  describe('the upgrade commands', () => {
    restoreLegacyTriggerColumnsForSuite();

    let restoreColumns: () => Promise<void>;

    beforeAll(async () => {
      const conditionTree = (await findRows()).find(
        ({ type }) => type === 'DATABASE_EVENT',
      )?.settings.conditionTree;

      expect(conditionTree).toBeDefined();

      // Those releases derived the identifier of an agent trigger, and its row keeps it from then on
      await globalThis.testDataSource.query(
        `UPDATE core."trigger" SET "universalIdentifier" = $2 WHERE "universalIdentifier" = $1`,
        [
          AGENT_TRIGGER_ID,
          getAgentTriggerUniversalIdentifier({
            applicationUniversalIdentifier: TEST_APP_ID,
            agentUniversalIdentifier: AGENT_ID,
            agentTriggerId: AGENT_TRIGGER_ID,
          }),
        ],
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatTriggerMaps']);

      restoreColumns = await seedLegacyTriggerColumns({
        logicFunctionColumns: {
          cronTriggerSettings: SCHEDULED_FUNCTION.cronTriggerSettings,
          databaseEventTriggerSettings: {
            eventName: 'company.updated',
            updatedFields: ['name'],
            conditionTree,
          },
        },
        agentTriggers: [
          {
            id: AGENT_TRIGGER_ID,
            type: 'APP_EVENT',
            settings: { eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID },
            isActive: true,
            instructions: 'Reply to this message',
          },
        ],
      });
      await writeAppEventTriggerColumn({
        eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
      });
    });

    afterAll(async () => {
      await restoreColumns();
      await writeAppEventTriggerColumn(null);
    });

    it('gets from the upgrade backfill the rows the engine writes', async () => {
      await expectBackfillToRestoreTriggerRows({
        findTriggerRows: findRows,
        backfill: backfillLogicFunctionAndAgentTriggers,
      });
    });

    it('gets from the upgrade backfill the tree the engine compiles from a text condition', async () => {
      const [{ databaseEventTriggerSettings }] =
        await globalThis.testDataSource.query(
          `SELECT "databaseEventTriggerSettings" FROM core."logicFunction" WHERE "universalIdentifier" = $1`,
          [SCHEDULED_FUNCTION_ID],
        );
      const { conditionTree, ...settingsWithoutTree } =
        databaseEventTriggerSettings;

      expect(conditionTree).toBeDefined();

      await expectBackfillToRestoreTriggerRows({
        findTriggerRows: findRows,
        backfill: backfillLogicFunctionAndAgentTriggers,
        seedLegacyStores: () =>
          seedLegacyTriggerColumns({
            logicFunctionColumns: {
              databaseEventTriggerSettings: {
                ...settingsWithoutTree,
                condition: 'employees > 100',
              },
            },
          }),
      });
    });

    it('gets no row from the upgrade backfill for a trigger the engine gives no row', async () => {
      const [{ databaseEventTriggerSettings }] =
        await globalThis.testDataSource.query(
          `SELECT "databaseEventTriggerSettings" FROM core."logicFunction" WHERE "universalIdentifier" = $1`,
          [SCHEDULED_FUNCTION_ID],
        );
      const { conditionTree: _conditionTree, ...settingsWithoutTree } =
        databaseEventTriggerSettings;

      const {
        engineRows,
        backfilledRows,
        backfillResult,
        secondBackfillResult,
      } = await backfillDeletedTriggerRows({
        findTriggerRows: findRows,
        backfill: backfillLogicFunctionAndAgentTriggers,
        seedLegacyStores: () =>
          seedLegacyTriggerColumns({
            logicFunctionColumns: {
              cronTriggerSettings: { pattern: 'every monday' },
              databaseEventTriggerSettings: {
                ...settingsWithoutTree,
                condition: 'noSuchField > 100',
              },
            },
            agentTriggers: [
              {
                id: AGENT_TRIGGER_ID,
                type: 'DATABASE_EVENT',
                settings: { eventName: 'company.*' },
                isActive: true,
                instructions: 'Reply to this message',
              },
              {
                id: uuidv4(),
                type: 'DATABASE_EVENT',
                settings: { eventName: '*.created' },
                isActive: true,
                instructions: 'Reply to this message',
              },
              {
                id: uuidv4(),
                type: 'CRON',
                settings: { pattern: '0 9 * * 1', spreadMs: 1 },
                isActive: true,
                instructions: 'Reply to this message',
              },
            ],
          }),
      });

      expect(backfilledRows).toEqual(
        engineRows.filter(
          ({ universalIdentifier }) =>
            universalIdentifier ===
            logicFunctionTriggerIdentifier({
              logicFunctionUniversalIdentifier: ON_MESSAGE_ADDED_FUNCTION_ID,
              triggerType: 'APP_EVENT',
            }),
        ),
      );
      expect(backfillResult.workspaceIdsOfUncompiledConditions).toEqual([
        SEED_APPLE_WORKSPACE_ID,
      ]);
      expect(
        secondBackfillResult.insertedTriggerCountByWorkspaceId.get(
          SEED_APPLE_WORKSPACE_ID,
        ),
      ).toBe(engineRows.length - backfilledRows.length);
      expect((await findRows()).map(({ id }) => id)).toHaveLength(
        engineRows.length,
      );
    });

    describe('the 2.77 reconciliation', () => {
      const NEW_AGENT_TRIGGER_ID = uuidv4();
      const reconcile = () =>
        reconcileLogicFunctionAndAgentTriggers(globalThis.testDataSource);
      const findComparableRows = async () =>
        (await findRows())
          .map(
            ({
              universalIdentifier,
              type,
              settings,
              isActive,
              targetSettings,
            }) => ({
              universalIdentifier,
              type,
              settings,
              isActive,
              targetSettings,
            }),
          )
          .sort((first, second) =>
            first.universalIdentifier.localeCompare(second.universalIdentifier),
          );

      it('changes nothing to the rows the engine wrote', async () => {
        const rowsBefore = await findRows();

        expect(await reconcile()).toMatchObject({
          changedTriggerCounts: { inserted: 0, updated: 0, deleted: 0 },
          changedWorkspaceIds: [],
        });
        await new ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand(
          getAppProviderByClassName('WorkspaceCacheService'),
        ).runDataMigration(globalThis.testDataSource);
        expect(await findRows()).toEqual(rowsBefore);
      });

      it('makes the rows match the legacy stores an older release wrote to, and reports the triggers left without a row', async () => {
        const engineRows = await findComparableRows();
        const [snapshot] = await globalThis.testDataSource.query(
          `SELECT
             (SELECT jsonb_agg(to_jsonb("trigger")) FROM core."trigger" "trigger"
              JOIN core."application" application ON application.id = "trigger"."applicationId"
              WHERE application."universalIdentifier" = $1) AS "triggerRows",
             (SELECT jsonb_agg(to_jsonb("logicFunction")) FROM core."logicFunction" "logicFunction"
              WHERE "logicFunction"."universalIdentifier" = ANY($2::uuid[])) AS "logicFunctions",
             (SELECT to_jsonb(agent) FROM core."agent" agent WHERE agent."universalIdentifier" = $3) AS agent`,
          [
            TEST_APP_ID,
            [SCHEDULED_FUNCTION_ID, ON_MESSAGE_ADDED_FUNCTION_ID],
            AGENT_ID,
          ],
        );

        // What a pod of the previous release does: it writes the legacy stores and no row
        await globalThis.testDataSource.query(
          `UPDATE core."logicFunction"
           SET "cronTriggerSettings" = '{"pattern": "0 10 * * 2"}'::jsonb,
               "databaseEventTriggerSettings" = "databaseEventTriggerSettings" - 'conditionTree'
                 || '{"condition": "noSuchField > 100"}'::jsonb,
               "updatedAt" = now()
           WHERE "universalIdentifier" = $1`,
          [SCHEDULED_FUNCTION_ID],
        );
        await globalThis.testDataSource.query(
          `UPDATE core."logicFunction" SET "appEventTriggerSettings" = NULL, "updatedAt" = now()
           WHERE "universalIdentifier" = $1`,
          [ON_MESSAGE_ADDED_FUNCTION_ID],
        );
        await globalThis.testDataSource.query(
          `UPDATE core."agent" SET triggers = $2::jsonb, "updatedAt" = now() WHERE "universalIdentifier" = $1`,
          [
            AGENT_ID,
            JSON.stringify([
              {
                id: AGENT_TRIGGER_ID,
                type: 'APP_EVENT',
                settings: { eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID },
                isActive: false,
                instructions: 'Reply politely',
                conversation: { scope: 'TRIGGER' },
              },
              {
                id: NEW_AGENT_TRIGGER_ID,
                type: 'CRON',
                settings: { pattern: '0 8 * * *' },
                isActive: true,
                instructions: 'Send the digest',
              },
            ]),
          ],
        );

        try {
          const result = await reconcile();
          const reconciledRows = await findComparableRows();

          expect(result).toEqual({
            changedTriggerCounts: { inserted: 1, updated: 2, deleted: 2 },
            changedWorkspaceIds: [SEED_APPLE_WORKSPACE_ID],
            legacyTriggersWithoutRow: [
              {
                reason: 'its text condition does not compile',
                triggerCount: 1,
                workspaceCount: 1,
                workspaceIds: [SEED_APPLE_WORKSPACE_ID],
              },
            ],
          });
          expect(reconciledRows).toEqual(
            [
              {
                universalIdentifier: logicFunctionTriggerIdentifier({
                  logicFunctionUniversalIdentifier: SCHEDULED_FUNCTION_ID,
                  triggerType: 'CRON',
                }),
                type: 'CRON',
                settings: { pattern: '0 10 * * 2' },
                isActive: true,
                targetSettings: null,
              },
              {
                universalIdentifier: getAgentTriggerUniversalIdentifier({
                  applicationUniversalIdentifier: TEST_APP_ID,
                  agentUniversalIdentifier: AGENT_ID,
                  agentTriggerId: AGENT_TRIGGER_ID,
                }),
                type: 'APP_EVENT',
                settings: { eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID },
                isActive: false,
                targetSettings: {
                  instructions: 'Reply politely',
                  conversation: { scope: 'TRIGGER' },
                },
              },
              {
                universalIdentifier: getAgentTriggerUniversalIdentifier({
                  applicationUniversalIdentifier: TEST_APP_ID,
                  agentUniversalIdentifier: AGENT_ID,
                  agentTriggerId: NEW_AGENT_TRIGGER_ID,
                }),
                type: 'CRON',
                settings: { pattern: '0 8 * * *' },
                isActive: true,
                targetSettings: { instructions: 'Send the digest' },
              },
            ].sort((first, second) =>
              first.universalIdentifier.localeCompare(
                second.universalIdentifier,
              ),
            ),
          );

          expect(await reconcile()).toMatchObject({
            changedTriggerCounts: { inserted: 0, updated: 0, deleted: 0 },
            changedWorkspaceIds: [],
          });
          expect(await findComparableRows()).toEqual(reconciledRows);
        } finally {
          await globalThis.testDataSource.query(
            `DELETE FROM core."trigger" "trigger" USING core."application" application
             WHERE application.id = "trigger"."applicationId" AND application."universalIdentifier" = $1`,
            [TEST_APP_ID],
          );
          await globalThis.testDataSource.query(
            `INSERT INTO core."trigger" SELECT * FROM jsonb_populate_recordset(NULL::core."trigger", $1::jsonb)`,
            [JSON.stringify(snapshot.triggerRows)],
          );
          await globalThis.testDataSource.query(
            `UPDATE core."logicFunction" "logicFunction"
             SET "cronTriggerSettings" = stored."cronTriggerSettings",
                 "databaseEventTriggerSettings" = stored."databaseEventTriggerSettings",
                 "appEventTriggerSettings" = stored."appEventTriggerSettings",
                 "updatedAt" = stored."updatedAt"
             FROM jsonb_populate_recordset(NULL::core."logicFunction", $1::jsonb) stored
             WHERE stored.id = "logicFunction".id`,
            [JSON.stringify(snapshot.logicFunctions)],
          );
          await globalThis.testDataSource.query(
            `UPDATE core."agent" SET triggers = $2::jsonb, "updatedAt" = $3 WHERE "universalIdentifier" = $1`,
            [
              AGENT_ID,
              JSON.stringify(snapshot.agent.triggers),
              snapshot.agent.updatedAt,
            ],
          );
        }

        expect(await findComparableRows()).toEqual(engineRows);
      });
    });
  });

  it('changes nothing when the same manifest is synced again, derived identifiers included', async () => {
    const rowsBefore = await findRows();

    const { data, errors } = await sync({
      logicFunctions: [SCHEDULED_FUNCTION, ON_MESSAGE_ADDED_FUNCTION],
    });

    expect(errors).toBeUndefined();
    expect(
      data.syncApplication.actions.filter(
        ({ metadataName }) => metadataName === 'trigger',
      ),
    ).toEqual([]);
    expect(await findRows()).toEqual(rowsBefore);
  });

  it.each([
    { title: 'created', universalIdentifier: uuidv4() },
    { title: 'updated', universalIdentifier: SCHEDULED_FUNCTION_ID },
  ])(
    'reports only the error of a logic function $title with a trigger',
    async ({ universalIdentifier }) => {
      const rowsBefore = await findRows();

      const { errors } = await sync({
        logicFunctions: [
          {
            ...SCHEDULED_FUNCTION,
            universalIdentifier,
            handlerName: 'not a handler',
          },
          ON_MESSAGE_ADDED_FUNCTION,
        ],
        expectToFail: true,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].extensions.summary).toEqual({
        totalErrors: 1,
        logicFunction: 1,
      });
      expect(errors[0].extensions.userFriendlyMessage).toBe(
        'Handler name is invalid',
      );
      expect(await findRows()).toEqual(rowsBefore);
    },
  );

  it('deletes the row of a trigger removed from its logic function', async () => {
    const { errors } = await sync({
      logicFunctions: [
        { ...SCHEDULED_FUNCTION, cronTriggerSettings: undefined },
        ON_MESSAGE_ADDED_FUNCTION,
      ],
    });

    expect(errors).toBeUndefined();
    expect(await findRowSummaries()).not.toContainEqual({
      universalIdentifier: logicFunctionTriggerIdentifier({
        logicFunctionUniversalIdentifier: SCHEDULED_FUNCTION_ID,
        triggerType: 'CRON',
      }),
      type: 'CRON',
    });
    expect(await findRows()).toHaveLength(3);
  });

  it('swaps the row when a logic function listens to another kind of event', async () => {
    const { errors } = await sync({
      logicFunctions: [
        {
          ...SCHEDULED_FUNCTION,
          eventTriggerSettings: ON_MESSAGE_ADDED_FUNCTION.eventTriggerSettings,
        },
        ON_MESSAGE_ADDED_FUNCTION,
      ],
    });

    expect(errors).toBeUndefined();

    const rowsOfScheduledFunction = (await findRows()).filter(
      ({ targetUniversalIdentifier }) =>
        targetUniversalIdentifier === SCHEDULED_FUNCTION_ID,
    );

    expect(
      rowsOfScheduledFunction.map(({ universalIdentifier, type }) => ({
        universalIdentifier,
        type,
      })),
    ).toEqual([
      {
        universalIdentifier: logicFunctionTriggerIdentifier({
          logicFunctionUniversalIdentifier: SCHEDULED_FUNCTION_ID,
          triggerType: 'CRON',
        }),
        type: 'CRON',
      },
      {
        universalIdentifier: logicFunctionTriggerIdentifier({
          logicFunctionUniversalIdentifier: SCHEDULED_FUNCTION_ID,
          triggerType: 'APP_EVENT',
        }),
        type: 'APP_EVENT',
      },
    ]);
  });

  it('creates one row per trigger a logic function lists, with the identifiers it declares', async () => {
    const [morningTriggerId, eveningTriggerId, routeTriggerId] = [
      uuidv4(),
      uuidv4(),
      uuidv4(),
    ];
    const { errors } = await sync({
      logicFunctions: [
        {
          ...buildLogicFunction(SCHEDULED_FUNCTION_ID, 'scheduled'),
          triggers: [
            {
              universalIdentifier: morningTriggerId,
              type: 'CRON',
              settings: { pattern: '0 9 * * *' },
            },
            {
              universalIdentifier: eveningTriggerId,
              type: 'CRON',
              settings: { pattern: '0 18 * * *' },
              isActive: false,
            },
            {
              universalIdentifier: routeTriggerId,
              type: 'ROUTE',
              settings: {
                path: `/${routeTriggerId}`,
                httpMethods: [HTTPMethod.GET, HTTPMethod.POST],
                isAuthRequired: true,
              },
            },
          ],
        },
        ON_MESSAGE_ADDED_FUNCTION,
      ],
    });

    expect(errors).toBeUndefined();

    const rows = (await findRows()).filter(
      ({ targetUniversalIdentifier }) =>
        targetUniversalIdentifier === SCHEDULED_FUNCTION_ID,
    );

    expect(rows).toHaveLength(3);
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          universalIdentifier: morningTriggerId,
          settings: { pattern: '0 9 * * *' },
          isActive: true,
        }),
        expect.objectContaining({
          universalIdentifier: eveningTriggerId,
          settings: { pattern: '0 18 * * *' },
          isActive: false,
        }),
        expect.objectContaining({
          universalIdentifier: routeTriggerId,
          type: 'ROUTE',
        }),
      ]),
    );
  });

  it('deletes the rows of a logic function and an agent removed from the manifest', async () => {
    const { errors } = await sync({
      logicFunctions: [ON_MESSAGE_ADDED_FUNCTION],
      agents: [],
    });

    expect(errors).toBeUndefined();
    expect(await findRowSummaries()).toEqual([
      {
        universalIdentifier: logicFunctionTriggerIdentifier({
          logicFunctionUniversalIdentifier: ON_MESSAGE_ADDED_FUNCTION_ID,
          triggerType: 'APP_EVENT',
        }),
        type: 'APP_EVENT',
      },
    ]);
  });

  it('creates the row of a logic function listening to an object of the workspace', async () => {
    const {
      data: {
        createOneObject: { id: objectMetadataId },
      },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: CUSTOM_OBJECT_NAME_SINGULAR,
        namePlural: `${CUSTOM_OBJECT_NAME_SINGULAR}s`,
        labelSingular: 'Trigger row gadget',
        labelPlural: 'Trigger row gadgets',
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    try {
      const { errors } = await sync({
        logicFunctions: [
          ON_MESSAGE_ADDED_FUNCTION,
          {
            ...buildLogicFunction(ON_GADGET_CREATED_FUNCTION_ID, 'on-gadget'),
            databaseEventTriggerSettings: {
              eventName: `${CUSTOM_OBJECT_NAME_SINGULAR}.created`,
            },
          },
        ],
        agents: [],
      });

      expect(errors).toBeUndefined();
      expect(
        (await findRows()).find(
          ({ targetUniversalIdentifier }) =>
            targetUniversalIdentifier === ON_GADGET_CREATED_FUNCTION_ID,
        ),
      ).toMatchObject({
        type: 'DATABASE_EVENT',
        settings: { objectMetadataId, action: 'created' },
      });
    } finally {
      await sync({ logicFunctions: [ON_MESSAGE_ADDED_FUNCTION], agents: [] });
      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: objectMetadataId,
          updatePayload: { isActive: false },
        },
      });
      await deleteOneObjectMetadata({
        expectToFail: false,
        input: { idToDelete: objectMetadataId },
      });
    }
  });

  it('creates the cron row of a logic function the pre-install sync created first', async () => {
    const preInstallFunction: LogicFunctionManifest = {
      ...buildLogicFunction(PRE_INSTALL_FUNCTION_ID, 'pre-install'),
      cronTriggerSettings: { pattern: '0 10 * * 1' },
    };
    const manifest = buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: {
        events: [MESSAGE_ADDED_EVENT],
        logicFunctions: [ON_MESSAGE_ADDED_FUNCTION, preInstallFunction],
      },
    });
    const [ownerFlatApplication] = await globalThis.testDataSource.query<
      FlatApplication[]
    >(
      `SELECT * FROM core."application" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [TEST_APP_ID, SEED_APPLE_WORKSPACE_ID],
    );

    await getAppProviderByClassName<ApplicationManifestMigrationService>(
      'ApplicationManifestMigrationService',
    ).syncPreInstallLogicFunctionFromManifest({
      manifest: {
        ...manifest,
        application: {
          ...manifest.application,
          preInstallLogicFunction: {
            universalIdentifier: PRE_INSTALL_FUNCTION_ID,
          },
        },
      },
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      ownerFlatApplication,
    });

    const { errors } = await syncApplication({ manifest });

    expect(errors).toBeUndefined();
    expect(await findRowSummaries()).toContainEqual({
      universalIdentifier: logicFunctionTriggerIdentifier({
        logicFunctionUniversalIdentifier: PRE_INSTALL_FUNCTION_ID,
        triggerType: 'CRON',
      }),
      type: 'CRON',
    });
  });

  it('deletes every row when the application is uninstalled', async () => {
    const [application] = await globalThis.testDataSource.query(
      `SELECT id FROM core."application" WHERE "universalIdentifier" = $1`,
      [TEST_APP_ID],
    );

    await uninstallApplication({ universalIdentifier: TEST_APP_ID });

    expect(
      await globalThis.testDataSource.query(
        `SELECT id FROM core."trigger" WHERE "applicationId" = $1`,
        [application.id],
      ),
    ).toEqual([]);
  });
});
