import { randomUUID } from 'node:crypto';

import request from 'supertest';

type McpToolCallResult = {
  content?: Array<{ type: string; text: string }>;
  isError?: boolean;
};

const baseUrl = `http://localhost:${APP_PORT}`;

const postMcp = (body: Record<string, unknown>, token: string) =>
  request(baseUrl)
    .post('/mcp')
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(JSON.stringify(body));

const callWorkflowTool = async <TResult>(
  toolName: string,
  args: Record<string, unknown>,
  token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
): Promise<TResult> => {
  const response = await postMcp(
    {
      jsonrpc: '2.0',
      method: 'tools/call',
      id: `call-${randomUUID()}`,
      params: {
        name: 'execute_tool',
        arguments: { toolName, arguments: args },
      },
    },
    token,
  ).expect(200);

  expect(response.body.error).toBeUndefined();

  const result = response.body.result as McpToolCallResult;
  const raw = result.content?.[0]?.text;

  expect(raw).toBeDefined();

  return JSON.parse(raw as string) as TResult;
};

const TRIGGER_ID = 'trigger';

const buildManualTrigger = () => ({
  name: 'Manual Trigger',
  type: 'MANUAL',
  settings: { outputSchema: {} },
  nextStepIds: [],
  position: { x: 0, y: 0 },
});

const buildIteratorStep = (id: string) => ({
  id,
  name: 'Loop over items',
  type: 'ITERATOR',
  valid: true,
  settings: {
    input: { items: ['a', 'b'] },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
  },
  nextStepIds: [],
});

const buildCodeFreeStep = (id: string, name: string) => ({
  id,
  name,
  type: 'CREATE_RECORD',
  valid: true,
  settings: {
    input: {
      objectName: 'company',
      objectRecord: { name: `${name} ${randomUUID()}` },
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
  },
  nextStepIds: [],
});

const readCoreWorkflowRow = async (coreWorkflowId: string) => {
  const rows = await global.testDataSource.query(
    `SELECT id, "workspaceWorkflowId" FROM core."workflow" WHERE id = $1`,
    [coreWorkflowId],
  );

  return rows[0] as { id: string; workspaceWorkflowId: string | null };
};

const readCoreVersionRow = async (coreWorkflowVersionId: string) => {
  const rows = await global.testDataSource.query(
    `SELECT id, steps, triggers, status
     FROM core."workflowVersion" WHERE id = $1`,
    [coreWorkflowVersionId],
  );

  return rows[0] as {
    id: string;
    steps: unknown[] | null;
    triggers: unknown[] | null;
    status: string;
  };
};

describe('workflow MCP tools on core identities (integration)', () => {
  const coreWorkflowIdsToDelete: string[] = [];

  afterAll(async () => {
    for (const coreWorkflowId of coreWorkflowIdsToDelete) {
      await callWorkflowTool('delete_workflow', { coreWorkflowId });
    }
  });

  describe('create → inspect → edit → validate → activate', () => {
    const iteratorStepId = randomUUID();
    const loopBodyStepId = randomUUID();
    const afterLoopStepId = randomUUID();
    const workflowName = `MCP core workflow ${randomUUID()}`;

    let coreWorkflowId: string;
    let coreWorkflowVersionId: string;

    it('should create a complete workflow and return core identifiers', async () => {
      const created = await callWorkflowTool<{
        success: boolean;
        result: { coreWorkflowId: string; coreWorkflowVersionId: string };
      }>('save_workflow', {
        name: workflowName,
        trigger: buildManualTrigger(),
        steps: [
          buildIteratorStep(iteratorStepId),
          buildCodeFreeStep(loopBodyStepId, 'Inside loop'),
          buildCodeFreeStep(afterLoopStepId, 'After loop'),
        ],
        edges: [
          { source: TRIGGER_ID, target: iteratorStepId },
          {
            source: iteratorStepId,
            target: loopBodyStepId,
            sourceConnectionOptions: {
              connectedStepType: 'ITERATOR',
              settings: { isConnectedToLoop: true },
            },
          },
          { source: loopBodyStepId, target: iteratorStepId },
          { source: iteratorStepId, target: afterLoopStepId },
        ],
      });

      expect(created.success).toBe(true);

      coreWorkflowId = created.result.coreWorkflowId;
      coreWorkflowVersionId = created.result.coreWorkflowVersionId;

      coreWorkflowIdsToDelete.push(coreWorkflowId);

      expect(coreWorkflowId).toBeDefined();
      expect(coreWorkflowVersionId).toBeDefined();
    });

    it('should create the workflow without workspace rows', async () => {
      const coreWorkflow = await readCoreWorkflowRow(coreWorkflowId);

      expect(coreWorkflow.workspaceWorkflowId).toBeNull();
    });

    it('should preserve the iterator loop connection and the step after the loop', async () => {
      const coreVersion = await readCoreVersionRow(coreWorkflowVersionId);
      const steps = (coreVersion.steps ?? []) as {
        id: string;
        type: string;
        nextStepIds?: string[];
        settings?: { input?: { initialLoopStepIds?: string[] } };
      }[];

      const iteratorStep = steps.find((step) => step.id === iteratorStepId);
      const loopBodyStep = steps.find((step) => step.id === loopBodyStepId);

      expect(iteratorStep?.settings?.input?.initialLoopStepIds).toEqual([
        loopBodyStepId,
      ]);
      expect(iteratorStep?.nextStepIds).toEqual([afterLoopStepId]);
      expect(loopBodyStep?.nextStepIds).toEqual([iteratorStepId]);
    });

    it('should persist the iterator output schema computed by the server, not the empty one sent by the tool', async () => {
      const coreVersion = await readCoreVersionRow(coreWorkflowVersionId);
      const iteratorStep = (
        (coreVersion.steps ?? []) as {
          id: string;
          settings?: { outputSchema?: Record<string, unknown> };
        }[]
      ).find((step) => step.id === iteratorStepId);

      expect(iteratorStep?.settings?.outputSchema).toEqual(
        expect.objectContaining({
          currentItem: expect.objectContaining({ label: 'Current Item' }),
          currentItemIndex: expect.anything(),
          hasProcessedAllItems: expect.anything(),
        }),
      );
    });

    it('should read the current version back by core workflow id', async () => {
      const current = await callWorkflowTool<{
        success: boolean;
        result: {
          coreWorkflowId: string;
          version: { coreWorkflowVersionId: string; steps: { id: string }[] };
        };
      }>('get_workflow', { coreWorkflowId });

      expect(current.success).toBe(true);
      expect(current.result.coreWorkflowId).toBe(coreWorkflowId);
      expect(current.result.version.coreWorkflowVersionId).toBe(
        coreWorkflowVersionId,
      );
      expect(current.result.version.steps.map(({ id }) => id)).toEqual(
        expect.arrayContaining([iteratorStepId, loopBodyStepId]),
      );
    });

    it('should list the workflow by its core id', async () => {
      const listed = await callWorkflowTool<{
        success: boolean;
        result: { workflows: { coreWorkflowId: string; name: string }[] };
      }>('list_workflows', { limit: 100 });

      expect(listed.success).toBe(true);
      expect(
        listed.result.workflows.some(
          (workflow) => workflow.coreWorkflowId === coreWorkflowId,
        ),
      ).toBe(true);
    });

    it('should list the workflow when filtering by status', async () => {
      const listed = await callWorkflowTool<{
        success: boolean;
        result: { workflows: { coreWorkflowId: string }[] };
      }>('list_workflows', { limit: 100, status: 'DRAFT' });

      expect(listed.success).toBe(true);
      expect(
        listed.result.workflows.some(
          (workflow) => workflow.coreWorkflowId === coreWorkflowId,
        ),
      ).toBe(true);
    });

    it('should list the workflow when no limit is passed', async () => {
      const listed = await callWorkflowTool<{
        success: boolean;
        result: { workflows: { coreWorkflowId: string }[] };
      }>('list_workflows', {});

      expect(listed.success).toBe(true);
      expect(listed.result.workflows.length).toBeGreaterThan(0);
    });

    it('should write an edit through the shared writer', async () => {
      const renamedStepName = `Renamed ${randomUUID()}`;
      const current = await callWorkflowTool<{
        result: {
          version: {
            trigger: Record<string, unknown>;
            steps: { id: string; name: string }[];
          };
        };
      }>('get_workflow', { coreWorkflowId });

      const saved = await callWorkflowTool<{
        success: boolean;
        result: { coreWorkflowVersionId: string };
      }>('save_workflow', {
        coreWorkflowId,
        trigger: current.result.version.trigger,
        steps: current.result.version.steps.map((step) =>
          step.id === loopBodyStepId
            ? { ...step, name: renamedStepName }
            : step,
        ),
      });

      expect(saved.success).toBe(true);
      expect(saved.result.coreWorkflowVersionId).toBe(coreWorkflowVersionId);

      const updatedCoreVersion = await readCoreVersionRow(
        coreWorkflowVersionId,
      );

      expect(
        (updatedCoreVersion.steps as { id: string; name: string }[]).find(
          (step) => step.id === loopBodyStepId,
        )?.name,
      ).toBe(renamedStepName);
    });

    it('should validate and activate using the core version id', async () => {
      const validated = await callWorkflowTool<{
        success: boolean;
        result: { version: { issues: unknown[] } };
      }>('get_workflow', { coreWorkflowVersionId });

      expect(validated.success).toBe(true);
      expect(validated.result.version.issues).toEqual([]);

      const activated = await callWorkflowTool<{ success: boolean }>(
        'update_workflow',
        { coreWorkflowVersionId, status: 'ACTIVE' },
      );

      expect(activated.success).toBe(true);

      const activatedCoreVersion = await readCoreVersionRow(
        coreWorkflowVersionId,
      );

      expect(activatedCoreVersion.status).toBe('ACTIVE');
    });

    it('should filter runs by core workflow id', async () => {
      const runs = await callWorkflowTool<{
        success: boolean;
        result: { workflowRuns: { coreWorkflowId: string }[] };
      }>('list_workflow_runs', { coreWorkflowId });

      expect(runs.success).toBe(true);
      expect(
        runs.result.workflowRuns.every(
          (run) => run.coreWorkflowId === coreWorkflowId,
        ),
      ).toBe(true);
    });
  });

  describe('deletion', () => {
    it('should report a missing core workflow instead of reporting a deletion', async () => {
      const result = await callWorkflowTool<{
        success: boolean;
        error?: string;
      }>('delete_workflow', { coreWorkflowId: randomUUID() });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Workflow not found');
    });

    it('should delete a workflow created through the old tool name', async () => {
      const created = await callWorkflowTool<{
        result: { coreWorkflowId: string };
      }>('create_complete_workflow', {
        name: `Deletable core workflow ${randomUUID()}`,
        description: 'Kept working for one release',
        trigger: buildManualTrigger(),
        steps: [buildCodeFreeStep(randomUUID(), 'Only step')],
        edges: [],
      });

      const result = await callWorkflowTool<{
        success: boolean;
        coreWorkflowId: string;
      }>('delete_workflow', {
        coreWorkflowId: created.result.coreWorkflowId,
      });

      expect(result.success).toBe(true);

      const remaining = await global.testDataSource.query(
        `SELECT id FROM core."workflow" WHERE id = $1`,
        [created.result.coreWorkflowId],
      );

      expect(remaining).toHaveLength(0);
    });
  });

  describe('API keys', () => {
    it('should refuse an API key on a tool that writes a workflow', async () => {
      const name = `API key workflow ${randomUUID()}`;

      const saved = await callWorkflowTool<{ success: boolean }>(
        'save_workflow',
        {
          name,
          trigger: buildManualTrigger(),
          steps: [buildCodeFreeStep(randomUUID(), 'Only step')],
          edges: [],
        },
        API_KEY_ACCESS_TOKEN,
      );

      expect(saved.success).toBe(false);

      const created = await global.testDataSource.query(
        `SELECT id FROM core."workflow" WHERE name = $1`,
        [name],
      );

      expect(created).toHaveLength(0);
    });

    it('should still let an API key read workflows', async () => {
      const listed = await callWorkflowTool<{ success: boolean }>(
        'list_workflows',
        {},
        API_KEY_ACCESS_TOKEN,
      );

      expect(listed.success).toBe(true);
    });
  });
});
