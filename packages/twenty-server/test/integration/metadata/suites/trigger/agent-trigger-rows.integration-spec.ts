import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { updateOneAgent } from 'test/integration/metadata/suites/agent/utils/update-one-agent.util';
import { expectBackfillToRestoreTriggerRows } from 'test/integration/metadata/suites/trigger/utils/expect-backfill-to-restore-trigger-rows.util';
import { findTriggerRowsOfAgent } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import {
  type AgentTrigger,
  getAgentTriggerUniversalIdentifier,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const CRON_TRIGGER: AgentTrigger = {
  id: '6f1b5a3e-3c3f-4f4a-9a43-0a7f5d6c2b11',
  type: 'CRON',
  isActive: false,
  instructions: null,
  conversation: { scope: 'TRIGGER' },
  settings: { pattern: '0 9 * * 1' },
};

const DATABASE_EVENT_TRIGGER: AgentTrigger = {
  id: '0d2b1a8c-77a4-4e2e-8f0c-3a8e9f6b4c22',
  type: 'DATABASE_EVENT',
  isActive: true,
  instructions: 'Qualify the company',
  settings: {
    eventName: 'company.updated',
    updatedFields: ['employees', 'accountOwner', 'accountOwnerId'],
    condition: 'employees > 100 and previous.employees <= 100',
  },
};

describe('trigger rows of an agent', () => {
  let agentId: string;
  let companyObjectMetadataId: string;
  let companyFieldMetadataIdByName: Record<string, string>;

  const setTriggers = (triggers: AgentTrigger[]) =>
    updateOneAgent({ expectToFail: false, input: { id: agentId, triggers } });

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
    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Trigger rows agent',
        icon: 'IconRobot',
        prompt: 'Qualify companies',
        modelId: TEST_AI_MODEL_ID,
        responseFormat: { type: 'text' },
      },
    });

    agentId = data.createOneAgent.id;
  });

  afterEach(async () => {
    const [agent] = await globalThis.testDataSource.query(
      `SELECT id FROM core."agent" WHERE id = $1`,
      [agentId],
    );

    if (isDefined(agent)) {
      await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    }
  });

  it('creates one row per trigger, with the references the names resolve to', async () => {
    await setTriggers([CRON_TRIGGER, DATABASE_EVENT_TRIGGER]);

    const [{ universalIdentifier, applicationUniversalIdentifier, triggers }] =
      await globalThis.testDataSource.query(
        `SELECT agent."universalIdentifier", agent.triggers,
           application."universalIdentifier" AS "applicationUniversalIdentifier"
         FROM core."agent" agent
         JOIN core."application" application ON application.id = agent."applicationId"
         WHERE agent.id = $1`,
        [agentId],
      );
    const identifierOf = ({ id }: AgentTrigger) =>
      getAgentTriggerUniversalIdentifier({
        applicationUniversalIdentifier,
        agentUniversalIdentifier: universalIdentifier,
        agentTriggerId: id,
      });

    expect(await findTriggerRowsOfAgent(agentId)).toMatchObject([
      {
        universalIdentifier: identifierOf(CRON_TRIGGER),
        type: 'CRON',
        settings: { pattern: '0 9 * * 1' },
        isActive: false,
        targetSettings: {
          instructions: null,
          conversation: { scope: 'TRIGGER' },
        },
      },
      {
        universalIdentifier: identifierOf(DATABASE_EVENT_TRIGGER),
        type: 'DATABASE_EVENT',
        settings: {
          objectMetadataId: companyObjectMetadataId,
          action: 'updated',
          watchedFieldMetadataIds: [
            companyFieldMetadataIdByName.employees,
            companyFieldMetadataIdByName.accountOwner,
          ],
          conditionTree: triggers[1].settings.conditionTree,
        },
        isActive: true,
        targetSettings: { instructions: 'Qualify the company' },
      },
    ]);
    expect(triggers[1].settings.conditionTree).toBeDefined();
  });

  it('updates, creates and deletes rows when the triggers change', async () => {
    await setTriggers([CRON_TRIGGER, DATABASE_EVENT_TRIGGER]);

    const [cronRowBefore] = await findTriggerRowsOfAgent(agentId);

    await setTriggers([
      { ...CRON_TRIGGER, isActive: true, instructions: 'Send the digest' },
      {
        id: '2c7e9d41-5b8a-4f0e-9d3c-6a1b2c3d4e55',
        type: 'DATABASE_EVENT',
        isActive: true,
        instructions: null,
        settings: { eventName: 'company.created' },
      },
    ]);

    const rows = await findTriggerRowsOfAgent(agentId);

    expect(rows).toMatchObject([
      {
        id: cronRowBefore.id,
        type: 'CRON',
        isActive: true,
        targetSettings: {
          instructions: 'Send the digest',
          conversation: { scope: 'TRIGGER' },
        },
      },
      {
        type: 'DATABASE_EVENT',
        settings: {
          objectMetadataId: companyObjectMetadataId,
          action: 'created',
        },
        targetSettings: { instructions: null },
      },
    ]);
    expect(rows).toHaveLength(2);
  });

  it('leaves the rows untouched when the agent changes but not its triggers', async () => {
    await setTriggers([CRON_TRIGGER]);

    const rowsBefore = await findTriggerRowsOfAgent(agentId);

    await updateOneAgent({
      expectToFail: false,
      input: { id: agentId, prompt: 'Another prompt' },
    });

    expect(await findTriggerRowsOfAgent(agentId)).toEqual(rowsBefore);
  });

  it('deletes the rows when the triggers are cleared', async () => {
    await setTriggers([CRON_TRIGGER, DATABASE_EVENT_TRIGGER]);
    await setTriggers([]);

    expect(await findTriggerRowsOfAgent(agentId)).toEqual([]);
  });

  it('deletes the rows with the agent', async () => {
    await setTriggers([CRON_TRIGGER, DATABASE_EVENT_TRIGGER]);
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });

    expect(await findTriggerRowsOfAgent(agentId)).toEqual([]);
  });

  it('gets from the upgrade backfill the rows the engine writes', async () => {
    await setTriggers([CRON_TRIGGER, DATABASE_EVENT_TRIGGER]);

    await expectBackfillToRestoreTriggerRows({
      findTriggerRows: () => findTriggerRowsOfAgent(agentId),
    });
  });
});
