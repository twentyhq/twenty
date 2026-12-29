import { randomUUID } from 'node:crypto';

import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { updateOneAgent } from 'test/integration/metadata/suites/agent/utils/update-one-agent.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { createOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/create-logic-function.util';
import { deleteLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/delete-logic-function.util';
import { findOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/find-one-logic-function.util';
import { createTrigger } from 'test/integration/metadata/suites/trigger/utils/create-trigger.util';
import { deleteTrigger } from 'test/integration/metadata/suites/trigger/utils/delete-trigger.util';
import {
  findTriggerRowsOfAgent,
  type TriggerRow,
} from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import { findTriggers } from 'test/integration/metadata/suites/trigger/utils/find-triggers.util';
import { updateTrigger } from 'test/integration/metadata/suites/trigger/utils/update-trigger.util';
import {
  MAX_TRIGGERS_PER_TARGET,
  type AgentManifest,
  type TriggerManifest,
} from 'twenty-shared/application';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const DAILY = { type: 'CRON' as const, settings: { pattern: '0 9 * * *' } };

const expectInvalid = (
  errors: { message: string; extensions?: unknown }[] | undefined,
  message: RegExp,
) => {
  expect(errors).toHaveLength(1);
  expect(JSON.stringify(errors)).toMatch(message);
  expect(JSON.stringify(errors)).not.toContain('INTERNAL_SERVER_ERROR');
};

describe('trigger API', () => {
  let agentId: string;
  let logicFunctionId: string;
  let companyObjectMetadataId: string;
  let companyFieldMetadataIdByName: Record<string, string>;

  beforeAll(async () => {
    const companyFields: {
      id: string;
      name: string;
      objectMetadataId: string;
    }[] = await globalThis.testDataSource.query(
      `SELECT "fieldMetadata".id, "fieldMetadata".name, "fieldMetadata"."objectMetadataId"
       FROM core."fieldMetadata" "fieldMetadata"
       JOIN core."objectMetadata" "objectMetadata" ON "objectMetadata".id = "fieldMetadata"."objectMetadataId"
       WHERE "objectMetadata"."nameSingular" = 'company' AND "objectMetadata"."workspaceId" = $1`,
      [SEED_APPLE_WORKSPACE_ID],
    );

    companyObjectMetadataId = companyFields[0].objectMetadataId;
    companyFieldMetadataIdByName = Object.fromEntries(
      companyFields.map(({ id, name }) => [name, id]),
    );
  });

  beforeEach(async () => {
    const [{ data: agentData }, { data: logicFunctionData }] =
      await Promise.all([
        createOneAgent({
          expectToFail: false,
          input: {
            label: `Trigger API agent ${randomUUID().slice(0, 8)}`,
            prompt: 'Qualify companies',
            modelId: TEST_AI_MODEL_ID,
          },
        }),
        createOneLogicFunction({
          expectToFail: false,
          input: { name: `trigger-api-${randomUUID().slice(0, 8)}` },
        }),
      ]);

    agentId = agentData.createOneAgent.id;
    logicFunctionId = logicFunctionData.createOneLogicFunction.id;
  });

  afterEach(async () => {
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    await deleteLogicFunction({
      expectToFail: false,
      input: { id: logicFunctionId },
    });
  });

  it('creates a record event trigger and returns its condition as text', async () => {
    const settings = {
      objectMetadataId: companyObjectMetadataId,
      action: 'updated',
      watchedFieldMetadataIds: [
        companyFieldMetadataIdByName.employees,
        companyFieldMetadataIdByName.accountOwner,
      ],
      condition: 'employees > 100 and previous.employees <= 100',
    };
    const {
      data: { createTrigger: trigger },
    } = await createTrigger({
      input: {
        agentId,
        type: 'DATABASE_EVENT',
        settings,
        targetSettings: {
          instructions: 'Qualify the company',
          conversation: { scope: 'TRIGGER' },
        },
      },
    });

    expect(trigger).toMatchObject({
      type: 'DATABASE_EVENT',
      isActive: true,
      agentId,
      logicFunctionId: null,
      settings,
      targetSettings: {
        instructions: 'Qualify the company',
        conversation: { scope: 'TRIGGER' },
      },
    });

    const [row]: TriggerRow[] = await findTriggerRowsOfAgent(agentId);

    expect(row.settings).not.toHaveProperty('condition');
    expect(row.settings.conditionTree).toMatchObject({
      type: 'GROUP',
      logicalOperator: 'AND',
    });

    const { data } = await findTriggers({ input: { agentId } });

    expect(data.triggers).toEqual([trigger]);
  });

  it('accepts back the settings it returned', async () => {
    const {
      data: { createTrigger: trigger },
    } = await createTrigger({
      input: {
        logicFunctionId,
        type: 'DATABASE_EVENT',
        settings: {
          objectMetadataId: companyObjectMetadataId,
          action: 'created',
          condition: 'employees > 100',
        },
      },
    });
    const { __typename: _typename, ...settings } = JSON.parse(
      JSON.stringify(trigger.settings),
    );
    const { data } = await updateTrigger({
      input: { id: trigger.id, update: { settings } },
    });

    expect(data.updateTrigger).toEqual(trigger);
  });

  it('pauses a trigger without touching its settings, and deletes it', async () => {
    const {
      data: { createTrigger: trigger },
    } = await createTrigger({ input: { agentId, ...DAILY } });
    const { data } = await updateTrigger({
      input: { id: trigger.id, update: { isActive: false } },
    });

    expect(data.updateTrigger).toEqual({ ...trigger, isActive: false });

    await deleteTrigger({ input: { id: trigger.id } });

    expect(await findTriggerRowsOfAgent(agentId)).toEqual([]);
  });

  it('gives a logic function several triggers of a type and tells its trigger types', async () => {
    for (const settings of [
      { pattern: '0 9 * * *' },
      { pattern: '0 18 * * *' },
    ]) {
      await createTrigger({
        input: { logicFunctionId, type: 'CRON', settings },
      });
    }

    await createTrigger({
      input: {
        logicFunctionId,
        type: 'ROUTE',
        settings: {
          path: `/${logicFunctionId}`,
          httpMethods: ['GET', 'POST'],
          isAuthRequired: true,
        },
      },
    });

    const { data } = await findOneLogicFunction({
      expectToFail: false,
      input: { id: logicFunctionId },
      gqlFields: 'id triggerTypes',
    });

    expect([...(data.findOneLogicFunction.triggerTypes ?? [])].sort()).toEqual([
      'CRON',
      'ROUTE',
    ]);
  });

  it('keeps the triggers of an agent when the agent changes, and deletes them with it', async () => {
    await createTrigger({ input: { agentId, ...DAILY } });

    const rowsBefore = await findTriggerRowsOfAgent(agentId);

    await updateOneAgent({
      expectToFail: false,
      input: { id: agentId, prompt: 'Another prompt' },
    });

    expect(await findTriggerRowsOfAgent(agentId)).toEqual(rowsBefore);

    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: `Deleted agent ${randomUUID().slice(0, 8)}`,
        prompt: 'Qualify companies',
        modelId: TEST_AI_MODEL_ID,
      },
    });
    const deletedAgentId = data.createOneAgent.id;

    await createTrigger({ input: { agentId: deletedAgentId, ...DAILY } });
    await deleteOneAgent({
      expectToFail: false,
      input: { id: deletedAgentId },
    });

    expect(await findTriggerRowsOfAgent(deletedAgentId)).toEqual([]);
  });

  it('refuses invalid settings', async () => {
    const cases = [
      {
        input: { agentId, ...DAILY, settings: { pattern: 'every monday' } },
        message: /cron/i,
      },
      {
        input: {
          agentId,
          type: 'DATABASE_EVENT' as const,
          settings: {
            objectMetadataId: companyObjectMetadataId,
            action: 'created',
            condition: 'unknownField > 0',
          },
        },
        message: /unknownField/,
      },
      {
        input: { agentId, type: 'DATABASE_EVENT' as const, settings: {} },
        message: /agent/i,
      },
      {
        input: { ...DAILY, agentId, logicFunctionId },
        message: /exactly one|only one|one of/i,
      },
    ];

    for (const { input, message } of cases) {
      const { errors } = await createTrigger({ input, expectToFail: true });

      expectInvalid(errors, message);
    }

    expect(await findTriggerRowsOfAgent(agentId)).toEqual([]);
  });

  it('refuses a second route with the same method and path', async () => {
    const buildRoute = (path: string) => ({
      logicFunctionId,
      type: 'ROUTE' as const,
      settings: { path, httpMethods: ['POST'], isAuthRequired: false },
    });

    await createTrigger({ input: buildRoute(`/${logicFunctionId}/:id`) });

    const { errors } = await createTrigger({
      input: buildRoute(`/${logicFunctionId}/:id`),
      expectToFail: true,
    });

    expectInvalid(errors, /route/i);
  });

  it('limits the triggers of a target', async () => {
    for (let index = 0; index < MAX_TRIGGERS_PER_TARGET; index++) {
      await createTrigger({ input: { agentId, ...DAILY } });
    }

    const { errors } = await createTrigger({
      input: { agentId, ...DAILY },
      expectToFail: true,
    });

    expectInvalid(errors, new RegExp(`${MAX_TRIGGERS_PER_TARGET}`));
  }, 120000);

  it('refuses a member who may not change the target', async () => {
    const {
      data: { createTrigger: trigger },
    } = await createTrigger({ input: { agentId, ...DAILY } });

    for (const { errors } of [
      await createTrigger({
        input: { agentId, ...DAILY },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        expectToFail: true,
      }),
      await updateTrigger({
        input: { id: trigger.id, update: { isActive: false } },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        expectToFail: true,
      }),
      await deleteTrigger({
        input: { id: trigger.id },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        expectToFail: true,
      }),
    ]) {
      expect(errors?.[0].extensions.code).toBe('FORBIDDEN');
    }

    expect(await findTriggerRowsOfAgent(agentId)).toMatchObject([
      { id: trigger.id, isActive: true },
    ]);
  });

  describe('of an installed application', () => {
    const applicationUniversalIdentifier = randomUUID();
    const agentManifest: AgentManifest = {
      universalIdentifier: randomUUID(),
      name: 'installed-agent',
      label: 'Installed agent',
      prompt: 'Qualify companies',
    };
    const syncTriggers = (triggers: TriggerManifest[]) =>
      syncApplication({
        manifest: buildBaseManifest({
          appId: applicationUniversalIdentifier,
          roleId: randomUUID(),
          overrides: { agents: [agentManifest], triggers },
        }),
        expectToFail: false,
      });
    const sync = (pattern: string, isActive?: boolean) =>
      syncTriggers([
        {
          universalIdentifier: triggerUniversalIdentifier,
          agentUniversalIdentifier: agentManifest.universalIdentifier,
          type: 'CRON',
          settings: { pattern },
          isActive,
        },
      ]);
    const triggerUniversalIdentifier = randomUUID();
    let installedAgentId: string;

    beforeAll(async () => {
      await setupApplicationForSync({
        applicationUniversalIdentifier,
        name: 'Trigger API application',
        description: 'App for testing the triggers an application ships',
        sourcePath: 'test-trigger-api',
      });
      await sync('0 9 * * *');

      [{ id: installedAgentId }] = await globalThis.testDataSource.query(
        `SELECT id FROM core.agent WHERE "universalIdentifier" = $1`,
        [agentManifest.universalIdentifier],
      );
    }, 120000);

    afterAll(async () => {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }, 120000);

    it('keeps the identifier of a trigger declared in the manifest', async () => {
      expect(await findTriggerRowsOfAgent(installedAgentId)).toMatchObject([
        {
          universalIdentifier: triggerUniversalIdentifier,
          type: 'CRON',
          settings: { pattern: '0 9 * * *' },
        },
      ]);
    });

    it('lets the workspace pause its trigger, not change, delete or add one', async () => {
      const [{ id }] = await findTriggerRowsOfAgent(installedAgentId);

      const refusals = [
        await updateTrigger({
          input: { id, update: { settings: { pattern: '0 8 * * *' } } },
          expectToFail: true,
        }),
        await deleteTrigger({ input: { id }, expectToFail: true }),
        await createTrigger({
          input: { agentId: installedAgentId, ...DAILY },
          expectToFail: true,
        }),
      ];

      for (const { errors } of refusals) {
        expectInvalid(errors, /installed application/i);
      }

      const { data } = await updateTrigger({
        input: { id, update: { isActive: false } },
      });

      expect(data.updateTrigger.isActive).toBe(false);
    });

    it('keeps the pause of the workspace when a new version changes the trigger', async () => {
      const [{ id }] = await findTriggerRowsOfAgent(installedAgentId);

      await updateTrigger({ input: { id, update: { isActive: false } } });
      await sync('0 10 * * *');

      expect(await findTriggerRowsOfAgent(installedAgentId)).toMatchObject([
        { settings: { pattern: '0 10 * * *' }, isActive: false },
      ]);

      await updateTrigger({ input: { id, update: { isActive: true } } });
      await sync('0 11 * * *');

      expect(await findTriggerRowsOfAgent(installedAgentId)).toMatchObject([
        { settings: { pattern: '0 11 * * *' }, isActive: true },
      ]);
    });

    it('keeps a trigger shipped inactive that way until the workspace resumes it', async () => {
      await syncTriggers([]);
      await sync('0 9 * * *', false);
      await sync('0 10 * * *', false);

      const [{ id, isActive }] = await findTriggerRowsOfAgent(installedAgentId);

      expect(isActive).toBe(false);

      await updateTrigger({ input: { id, update: { isActive: true } } });
      await sync('0 11 * * *', false);

      expect(await findTriggerRowsOfAgent(installedAgentId)).toMatchObject([
        { settings: { pattern: '0 11 * * *' }, isActive: true },
      ]);
    });
  });
});
