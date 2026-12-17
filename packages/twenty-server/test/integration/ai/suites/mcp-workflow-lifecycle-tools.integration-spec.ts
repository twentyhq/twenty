import { randomUUID } from 'node:crypto';

import request from 'supertest';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type ToolResult<TResult = Record<string, unknown>> = {
  success: boolean;
  message: string;
  error?: string;
  result: TResult;
};

const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const callTool = async <TResult = Record<string, unknown>>({
  toolName,
  args,
  token = API_KEY_ACCESS_TOKEN,
}: {
  toolName: string;
  args: Record<string, unknown>;
  token?: string;
}): Promise<ToolResult<TResult>> => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .post('/mcp')
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/call',
        id: `call-${randomUUID()}`,
        params: {
          name: 'execute_tool',
          arguments: { toolName, arguments: args },
        },
      }),
    )
    .expect(200);

  expect(response.body.error).toBeUndefined();

  return JSON.parse(response.body.result.content[0].text);
};

const createWorkflow = async (name: string) => {
  const stepId = randomUUID();

  const created = await callTool<{
    coreWorkflowId: string;
    coreWorkflowVersionId: string;
  }>({
    toolName: 'save_workflow',
    args: {
      name,
      trigger: {
        name: 'Manual Trigger',
        type: 'MANUAL',
        settings: { outputSchema: {} },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
      steps: [
        {
          id: stepId,
          name: 'Create company',
          type: 'CREATE_RECORD',
          valid: true,
          settings: {
            input: {
              objectName: 'company',
              objectRecord: { name: `Lifecycle ${randomUUID()}` },
            },
            outputSchema: {},
            errorHandlingOptions: {
              retryOnFailure: { value: 0 },
              continueOnFailure: { value: false },
            },
          },
          nextStepIds: [],
        },
      ],
      edges: [{ source: 'trigger', target: stepId }],
    },
  });

  expect(created.success).toBe(true);

  return created.result;
};

const readCoreWorkflowName = async (coreWorkflowId: string) => {
  const [row] = await global.testDataSource.query<{ name: string }[]>(
    `SELECT name FROM core."workflow" WHERE id = $1`,
    [coreWorkflowId],
  );

  return row?.name;
};

const insertWorkflowRun = async ({
  coreWorkflowId,
  coreWorkflowVersionId,
  status,
}: {
  coreWorkflowId: string;
  coreWorkflowVersionId: string;
  status: string;
}) => {
  const workflowRunId = randomUUID();

  await global.testDataSource.query(
    `INSERT INTO "${WORKSPACE_SCHEMA}"."workflowRun" (id, name, "coreWorkflowId", "coreWorkflowVersionId", status, "enqueuedAt", position, state) VALUES ($1, 'Lifecycle run', $2, $3, $4, NOW(), 0, $5)`,
    [
      workflowRunId,
      coreWorkflowId,
      coreWorkflowVersionId,
      status,
      JSON.stringify({
        flow: {
          trigger: {
            name: 'Manual Trigger',
            type: 'MANUAL',
            settings: { outputSchema: {} },
            nextStepIds: [],
          },
          steps: [],
        },
        stepInfos: { trigger: { status: 'NOT_STARTED', result: {} } },
      }),
    ],
  );

  return workflowRunId;
};

const readWorkflowRunStatus = async (workflowRunId: string) => {
  const [row] = await global.testDataSource.query<{ status: string }[]>(
    `SELECT status FROM "${WORKSPACE_SCHEMA}"."workflowRun" WHERE id = $1`,
    [workflowRunId],
  );

  return row?.status;
};

describe('MCP workflow lifecycle tools (integration)', () => {
  const coreWorkflowIdsToDelete: string[] = [];
  const workflowRunIdsToDelete: string[] = [];

  let coreWorkflowId: string;
  let coreWorkflowVersionId: string;

  beforeAll(async () => {
    ({ coreWorkflowId, coreWorkflowVersionId } = await createWorkflow(
      `Lifecycle workflow ${randomUUID()}`,
    ));
    coreWorkflowIdsToDelete.push(coreWorkflowId);
  });

  afterAll(async () => {
    if (workflowRunIdsToDelete.length > 0) {
      await global.testDataSource.query(
        `DELETE FROM "${WORKSPACE_SCHEMA}"."workflowRun" WHERE id = ANY($1)`,
        [workflowRunIdsToDelete],
      );
    }

    for (const coreWorkflowIdToDelete of coreWorkflowIdsToDelete) {
      await callTool({
        toolName: 'delete_workflow',
        args: {
          coreWorkflowId: coreWorkflowIdToDelete,
        },
      });
    }
  });

  describe('workflows and versions', () => {
    it('should rename a workflow', async () => {
      const name = `Renamed lifecycle workflow ${randomUUID()}`;

      const updated = await callTool<{ name: string }>({
        toolName: 'update_workflow',
        args: {
          coreWorkflowId,
          name,
        },
      });

      expect(updated.success).toBe(true);
      expect(updated.result.name).toBe(name);
      expect(await readCoreWorkflowName(coreWorkflowId)).toBe(name);
    });

    it('should refuse an update that changes nothing', async () => {
      const updated = await callTool({
        toolName: 'update_workflow',
        args: { coreWorkflowId },
      });

      expect(updated.success).toBe(false);
    });

    it('should list the versions of a workflow', async () => {
      const read = await callTool<{
        versions: { coreWorkflowVersionId: string; status: string }[];
      }>({ toolName: 'get_workflow', args: { coreWorkflowId } });

      expect(read.success).toBe(true);
      expect(read.result.versions).toEqual([
        expect.objectContaining({ coreWorkflowVersionId, status: 'DRAFT' }),
      ]);
    });

    it('should report a missing workflow', async () => {
      const read = await callTool({
        toolName: 'get_workflow',
        args: {
          coreWorkflowId: randomUUID(),
        },
      });

      expect(read.success).toBe(false);
      expect(read.error).toBe('Workflow not found');
    });

    it('should not discard the only version of a workflow', async () => {
      const discarded = await callTool({
        toolName: 'discard_workflow_draft',
        args: {
          coreWorkflowVersionId,
        },
      });

      expect(discarded.success).toBe(false);
    });

    it('should discard a draft created from the active version', async () => {
      const activated = await callTool<{ status: string }>({
        toolName: 'update_workflow',
        args: { coreWorkflowId, status: 'ACTIVE' },
      });

      expect(activated.error).toBeUndefined();
      expect(activated.success).toBe(true);
      expect(activated.result.status).toBe('ACTIVE');

      const { result: active } = await callTool<{
        version: { trigger: unknown; steps: unknown[] };
      }>({ toolName: 'get_workflow', args: { coreWorkflowId } });

      const drafted = await callTool<{
        coreWorkflowVersionId: string;
        status: string;
      }>({
        toolName: 'save_workflow',
        args: {
          coreWorkflowId,
          trigger: active.version.trigger,
          steps: active.version.steps,
        },
      });

      expect(drafted.error).toBeUndefined();
      expect(drafted.success).toBe(true);
      expect(drafted.result.status).toBe('DRAFT');
      expect(drafted.result.coreWorkflowVersionId).not.toBe(
        coreWorkflowVersionId,
      );

      const discarded = await callTool<{ coreWorkflowId: string }>({
        toolName: 'discard_workflow_draft',
        args: { coreWorkflowVersionId: drafted.result.coreWorkflowVersionId },
      });

      expect(discarded.success).toBe(true);
      expect(discarded.result.coreWorkflowId).toBe(coreWorkflowId);

      const { result: after } = await callTool<{
        versions: { status: string }[];
      }>({ toolName: 'get_workflow', args: { coreWorkflowId } });

      expect(after.versions.map(({ status }) => status)).toEqual(['ACTIVE']);
    });

    it('should duplicate a workflow from one of its versions', async () => {
      const duplicated = await callTool<{
        coreWorkflowId: string;
        name: string;
      }>({
        toolName: 'duplicate_workflow',
        args: { coreWorkflowId, coreWorkflowVersionId },
      });

      expect(duplicated.success).toBe(true);
      coreWorkflowIdsToDelete.push(duplicated.result.coreWorkflowId);

      expect(duplicated.result.coreWorkflowId).not.toBe(coreWorkflowId);
      expect(duplicated.result.name).toMatch(/\(Duplicate\)$/);

      const { result } = await callTool<{
        versions: { status: string }[];
      }>({
        toolName: 'get_workflow',
        args: {
          coreWorkflowId: duplicated.result.coreWorkflowId,
        },
      });

      expect(result.versions.map(({ status }) => status)).toEqual(['DRAFT']);
    });
  });

  describe('runs', () => {
    it('should stop an enqueued run', async () => {
      const workflowRunId = await insertWorkflowRun({
        coreWorkflowId,
        coreWorkflowVersionId,
        status: 'ENQUEUED',
      });

      workflowRunIdsToDelete.push(workflowRunId);

      const stopped = await callTool<{ status: string }>({
        toolName: 'update_workflow_run',
        args: {
          workflowRunId,
          action: 'STOP',
        },
      });

      expect(stopped.success).toBe(true);
      expect(stopped.result.status).toBe('STOPPED');
      expect(await readWorkflowRunStatus(workflowRunId)).toBe('STOPPED');
    });

    it('should refuse to stop or retry a completed run', async () => {
      const workflowRunId = await insertWorkflowRun({
        coreWorkflowId,
        coreWorkflowVersionId,
        status: 'COMPLETED',
      });

      workflowRunIdsToDelete.push(workflowRunId);

      const stopped = await callTool({
        toolName: 'update_workflow_run',
        args: { workflowRunId, action: 'STOP' },
      });
      const retried = await callTool({
        toolName: 'update_workflow_run',
        args: { workflowRunId, action: 'RETRY' },
      });

      expect(stopped.success).toBe(false);
      expect(stopped.message).toContain('COMPLETED');
      expect(retried.success).toBe(false);
      expect(retried.message).toContain('COMPLETED');
      expect(await readWorkflowRunStatus(workflowRunId)).toBe('COMPLETED');
    });

    it('should not report a retry for a run that is already running', async () => {
      const workflowRunId = await insertWorkflowRun({
        coreWorkflowId,
        coreWorkflowVersionId,
        status: 'RUNNING',
      });

      workflowRunIdsToDelete.push(workflowRunId);

      const retried = await callTool({
        toolName: 'update_workflow_run',
        args: { workflowRunId, action: 'RETRY' },
      });

      expect(retried.success).toBe(false);
      expect(retried.message).toContain('it is RUNNING');
    });

    it('should report a missing run', async () => {
      const workflowRunId = randomUUID();

      for (const action of ['STOP', 'RETRY']) {
        const result = await callTool({
          toolName: 'update_workflow_run',
          args: { workflowRunId, action },
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Workflow run not found');
      }
    });

    describe('form answers', () => {
      let workflowRunId: string;

      const buildFormAnswer = () => ({
        workflowRunId,
        action: 'SUBMIT_FORM',
        stepId: randomUUID(),
        response: { name: 'Acme' },
      });

      beforeAll(async () => {
        workflowRunId = await insertWorkflowRun({
          coreWorkflowId,
          coreWorkflowVersionId,
          status: 'RUNNING',
        });

        workflowRunIdsToDelete.push(workflowRunId);
      });

      it('should not let an API key answer a form', async () => {
        const submitted = await callTool({
          toolName: 'update_workflow_run',
          args: buildFormAnswer(),
        });

        expect(submitted.success).toBe(false);
        expect(submitted.error).toContain('acting for a workspace member');
      });

      it('should refuse a form answer for a step that is not a form of the run', async () => {
        const submitted = await callTool({
          toolName: 'update_workflow_run',
          args: buildFormAnswer(),
          token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        });

        expect(submitted.success).toBe(false);
        expect(submitted.error).toBe('Step is not a form step of this run');
      });
    });
  });
});
