import { randomUUID } from 'node:crypto';

import { type ToolSet } from 'ai';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  buildAgentExecutionResult,
  buildToolCallStepResult,
  mockAgentRunTurnsWith,
} from 'test/utils/mock-agent-run-turns.util';
import { type AgentTrigger } from 'twenty-shared/application';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { type AgentExecutionResult } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-execution-result.type';
import { type AgentTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-runner.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const schema = getWorkspaceSchemaName(workspaceId);

const buildReply = (response: string): AgentExecutionResult =>
  buildAgentExecutionResult({
    isPaused: false,
    result: { response },
    steps: [
      { content: [{ type: 'text', text: response }] },
    ] as AgentExecutionResult['steps'],
  });

type RunAgentExecute = (
  input: { agentId: string; prompt: string },
  options: { toolCallId: string; messages: [] },
) => Promise<unknown>;

// calls the run_agent tool the turn was given, as the model would, and ends the turn on it
const handWorkTo = async ({
  pausingTools,
  agentId,
}: {
  pausingTools: ToolSet | undefined;
  agentId: string;
}): Promise<AgentExecutionResult> => {
  const execute = pausingTools?.run_agent?.execute as
    | RunAgentExecute
    | undefined;

  assertIsDefinedOrThrow(execute);

  return buildAgentExecutionResult({
    isPaused: true,
    steps: [
      buildToolCallStepResult({
        toolCallId: 'wait-1',
        toolName: 'run_agent',
        output: await execute(
          { agentId, prompt: 'Find three leads' },
          { toolCallId: 'wait-1', messages: [] },
        ),
      }),
    ],
  });
};

const findTurns = (agentId: string) =>
  global.testDataSource.query(
    `SELECT status, "threadId" FROM "${schema}"."agentTurn"
     WHERE "agentId" = $1 ORDER BY "createdAt"`,
    [agentId],
  );

const findWaitsOnRuns = () =>
  global.testDataSource.query(
    `SELECT "ownerId" AS "threadId", condition FROM core."pendingWakeUp"
     WHERE "ownerType" = 'AGENT_RUN' AND condition->>'type' = 'RUN'`,
  );

describe('agent runs that hand work to another agent (integration)', () => {
  const trigger: AgentTrigger = {
    id: randomUUID(),
    type: 'CRON',
    isActive: true,
    instructions: 'Review the pipeline',
    settings: { pattern: '0 9 * * *' },
  };
  let roleId: string;
  let delegatingAgentId: string;
  let researcherAgentId: string;

  beforeAll(async () => {
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: `Delegation role ${randomUUID().slice(0, 8)}`,
        description: 'Role of the agents of the delegation tests',
        canUpdateAllSettings: false,
        canAccessAllTools: true,
        // an agent hands work only to the agents of applications its role may use
        canAccessAllApplications: true,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
        canBeAssignedToUsers: false,
        canBeAssignedToAgents: true,
        canBeAssignedToApiKeys: false,
      },
    });

    roleId = roleData.createOneRole.id;

    const { data: delegatingAgent } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Pipeline reviewer',
        prompt: 'Review the pipeline',
        modelId: TEST_AI_MODEL_ID,
        roleId,
        triggers: [trigger],
      },
    });
    const { data: researcherAgent } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Lead researcher',
        description: 'Finds leads',
        prompt: 'Research leads',
        modelId: TEST_AI_MODEL_ID,
        roleId,
      },
    });

    delegatingAgentId = delegatingAgent.createOneAgent.id;
    researcherAgentId = researcherAgent.createOneAgent.id;
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    await deleteOneAgent({
      expectToFail: false,
      input: { id: delegatingAgentId },
    });
    await deleteOneAgent({
      expectToFail: false,
      input: { id: researcherAgentId },
    });
    await deleteOneRole({ expectToFail: false, input: { idToDelete: roleId } });
  });

  it('pauses the run on the agent it handed work to and goes on with its reply', async () => {
    let delegatingTurnCount = 0;

    const startTurn = mockAgentRunTurnsWith(
      async ({ persona, pausingTools }) => {
        if (persona.agentId !== delegatingAgentId) {
          return buildReply('Three leads');
        }

        delegatingTurnCount += 1;

        if (delegatingTurnCount > 1) {
          return buildReply('Reviewed');
        }

        return handWorkTo({ pausingTools, agentId: researcherAgentId });
      },
    );

    await getAppProviderByClassName<AgentTriggerRunnerService>(
      'AgentTriggerRunnerService',
    ).run({
      workspaceId,
      agentId: delegatingAgentId,
      triggerId: trigger.id,
      payload: { type: 'CRON', firedAt: new Date().toISOString() },
    });

    await expectEventually(async () => {
      expect(
        (await findTurns(delegatingAgentId)).map(
          ({ status }: { status: string }) => status,
        ),
      ).toEqual(['completed', 'completed']);
    });

    const [researcherTurn, ...otherResearcherTurns] =
      await findTurns(researcherAgentId);
    const [delegatingTurn] = await findTurns(delegatingAgentId);

    expect(otherResearcherTurns).toEqual([]);
    expect(researcherTurn.status).toBe('completed');
    expect(researcherTurn.threadId).not.toBe(delegatingTurn.threadId);
    expect(await findWaitsOnRuns()).toEqual([]);

    const turnInputs = startTurn.mock.calls.map(([input]) => input);
    const researcherInput = turnInputs.find(
      ({ persona }) => persona.agentId === researcherAgentId,
    );
    const delegatingInputs = turnInputs.filter(
      ({ persona }) => persona.agentId === delegatingAgentId,
    );

    assertIsDefinedOrThrow(researcherInput);
    assertIsDefinedOrThrow(researcherInput.executionContext.authContext);

    // the agent worked for acts within the limits of the agent that asked, and cannot ask in turn
    expect(
      getAuthContextLimits(researcherInput.executionContext.authContext),
    ).toContainEqual({ type: 'agent', agentId: delegatingAgentId });
    expect(Object.keys(researcherInput.pausingTools ?? {})).not.toContain(
      'run_agent',
    );
    expect(JSON.stringify(researcherInput.messages)).toContain(
      'Find three leads',
    );

    expect(delegatingInputs).toHaveLength(2);
    expect(JSON.stringify(delegatingInputs[1].priorMessages)).toContain(
      'Three leads',
    );
  });
  it('goes on with the failure of the agent it handed work to', async () => {
    let delegatingTurnCount = 0;

    const startTurn = mockAgentRunTurnsWith(
      async ({ persona, pausingTools }) => {
        if (persona.agentId !== delegatingAgentId) {
          throw new Error('The model is unavailable');
        }

        delegatingTurnCount += 1;

        if (delegatingTurnCount > 1) {
          return buildReply('Reviewed without the leads');
        }

        return handWorkTo({ pausingTools, agentId: researcherAgentId });
      },
    );

    const turnCountBefore = (await findTurns(delegatingAgentId)).length;

    await getAppProviderByClassName<AgentTriggerRunnerService>(
      'AgentTriggerRunnerService',
    ).run({
      workspaceId,
      agentId: delegatingAgentId,
      triggerId: trigger.id,
      payload: { type: 'CRON', firedAt: new Date().toISOString() },
    });

    await expectEventually(async () => {
      expect(
        (await findTurns(delegatingAgentId))
          .slice(turnCountBefore)
          .map(({ status }: { status: string }) => status),
      ).toEqual(['completed', 'completed']);
    });

    expect(await findWaitsOnRuns()).toEqual([]);

    const delegatingInputs = startTurn.mock.calls
      .map(([input]) => input)
      .filter(({ persona }) => persona.agentId === delegatingAgentId);

    expect(JSON.stringify(delegatingInputs[1].priorMessages)).toContain(
      'The agent failed',
    );
  });
});
