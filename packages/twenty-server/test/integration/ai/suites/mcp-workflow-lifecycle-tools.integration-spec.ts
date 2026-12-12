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

const callTool = async <TResult = Record<string, unknown>>(
  toolName: string,
  args: Record<string, unknown>,
): Promise<ToolResult<TResult>> => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .post('/mcp')
    .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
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
  }>('create_complete_workflow', {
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
  });

  expect(created.success).toBe(true);

  return created.result;
};

const readCoreWorkflowName = async (coreWorkflowId: string) => {
  const [row] = await global.testDataSource.query(
    `SELECT name FROM core."workflow" WHERE id = $1`,
    [coreWorkflowId],
  );

  return row?.name as string | undefined;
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
  const [row] = await global.testDataSource.query(
    `SELECT status FROM "${WORKSPACE_SCHEMA}"."workflowRun" WHERE id = $1`,
    [workflowRunId],
  );

  return row?.status as string | undefined;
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
      await callTool('delete_workflow', {
        coreWorkflowId: coreWorkflowIdToDelete,
      });
    }
  });

  describe('workflows and versions', () => {
    it('should rename a workflow', async () => {
      const name = `Renamed lifecycle workflow ${randomUUID()}`;

      const updated = await callTool<{ name: string }>('update_workflow', {
        coreWorkflowId,
        name,
      });

      expect(updated.success).toBe(true);
      expect(updated.result.name).toBe(name);
      expect(await readCoreWorkflowName(coreWorkflowId)).toBe(name);
    });

    it('should refuse an update that changes nothing', async () => {
      const updated = await callTool('update_workflow', { coreWorkflowId });

      expect(updated.success).toBe(false);
    });

    it('should list the versions of a workflow', async () => {
      const listed = await callTool<{
        workflowVersions: { coreWorkflowVersionId: string; status: string }[];
      }>('list_workflow_versions', { coreWorkflowId });

      expect(listed.success).toBe(true);
      expect(listed.result.workflowVersions).toEqual([
        expect.objectContaining({ coreWorkflowVersionId, status: 'DRAFT' }),
      ]);
    });

    it('should report a missing workflow when listing versions', async () => {
      const listed = await callTool('list_workflow_versions', {
        coreWorkflowId: randomUUID(),
      });

      expect(listed.success).toBe(false);
      expect(listed.error).toBe('Workflow not found');
    });

    it('should not discard the only version of a workflow', async () => {
      const discarded = await callTool('discard_workflow_draft', {
        coreWorkflowVersionId,
      });

      expect(discarded.success).toBe(false);
    });

    it('should discard a draft created from the active version', async () => {
      const activated = await callTool('activate_workflow_version', {
        coreWorkflowVersionId,
      });

      expect(activated.error).toBeUndefined();
      expect(activated.success).toBe(true);

      const drafted = await callTool<{ id: string }>(
        'create_draft_from_workflow_version',
        { coreWorkflowId, coreWorkflowVersionIdToCopy: coreWorkflowVersionId },
      );

      expect(drafted.error).toBeUndefined();
      expect(drafted.success).toBe(true);

      const { result: before } = await callTool<{
        workflowVersions: { coreWorkflowVersionId: string; status: string }[];
      }>('list_workflow_versions', { coreWorkflowId });
      const draftVersion = before.workflowVersions.find(
        ({ status }) => status === 'DRAFT',
      );

      expect(draftVersion).toBeDefined();

      const discarded = await callTool<{ coreWorkflowId: string }>(
        'discard_workflow_draft',
        { coreWorkflowVersionId: draftVersion?.coreWorkflowVersionId },
      );

      expect(discarded.success).toBe(true);
      expect(discarded.result.coreWorkflowId).toBe(coreWorkflowId);

      const { result: after } = await callTool<{
        workflowVersions: { status: string }[];
      }>('list_workflow_versions', { coreWorkflowId });

      expect(after.workflowVersions.map(({ status }) => status)).toEqual([
        'ACTIVE',
      ]);
    });

    it('should duplicate a workflow from one of its versions', async () => {
      const duplicated = await callTool<{
        coreWorkflowId: string;
        name: string;
      }>('duplicate_workflow', { coreWorkflowId, coreWorkflowVersionId });

      expect(duplicated.success).toBe(true);
      coreWorkflowIdsToDelete.push(duplicated.result.coreWorkflowId);

      expect(duplicated.result.coreWorkflowId).not.toBe(coreWorkflowId);
      expect(duplicated.result.name).toMatch(/\(Duplicate\)$/);

      const { result } = await callTool<{
        workflowVersions: { status: string }[];
      }>('list_workflow_versions', {
        coreWorkflowId: duplicated.result.coreWorkflowId,
      });

      expect(result.workflowVersions.map(({ status }) => status)).toEqual([
        'DRAFT',
      ]);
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

      const stopped = await callTool<{ status: string }>('stop_workflow_run', {
        workflowRunId,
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

      const stopped = await callTool('stop_workflow_run', { workflowRunId });
      const retried = await callTool('retry_workflow_run', { workflowRunId });

      expect(stopped.success).toBe(false);
      expect(stopped.message).toContain('COMPLETED');
      expect(retried.success).toBe(false);
      expect(retried.message).toContain('COMPLETED');
      expect(await readWorkflowRunStatus(workflowRunId)).toBe('COMPLETED');
    });

    it('should report a missing run', async () => {
      const workflowRunId = randomUUID();

      for (const toolName of ['stop_workflow_run', 'retry_workflow_run']) {
        const result = await callTool(toolName, { workflowRunId });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Workflow run not found');
      }
    });

    it('should refuse a form answer for a step that is not a form of the run', async () => {
      const workflowRunId = await insertWorkflowRun({
        coreWorkflowId,
        coreWorkflowVersionId,
        status: 'RUNNING',
      });

      workflowRunIdsToDelete.push(workflowRunId);

      const submitted = await callTool('submit_workflow_form_step', {
        workflowRunId,
        stepId: randomUUID(),
        response: { name: 'Acme' },
      });

      expect(submitted.success).toBe(false);
      expect(submitted.error).toBe('Step is not a form step of this run');
    });
  });
});
