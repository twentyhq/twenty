import {
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type DropKeysWorkflowSchemasDoNotDeclareCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797411294449-drop-keys-workflow-schemas-do-not-declare.command';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type StoredNode = Record<string, unknown> & {
  position?: Record<string, unknown>;
  settings: Record<string, unknown>;
};

describe('2-73 workspace command - drop keys workflow schemas do not declare (integration)', () => {
  let command: DropKeysWorkflowSchemasDoNotDeclareCommand;
  let coreWorkflowId: string;
  let coreWorkflowVersionId: string;
  let declaredSteps: StoredNode[];
  let declaredTriggers: StoredNode[];

  const runCommand = (options: { dryRun?: boolean } = {}) =>
    command.runOnWorkspace({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      options,
      index: 0,
      total: 1,
      dataSource: global.testDataSource,
    });

  const readVersion = async (): Promise<{
    steps: StoredNode[];
    triggers: StoredNode[];
  }> => {
    const [{ steps, triggers }] = await global.testDataSource.query(
      `SELECT steps, triggers FROM core."workflowVersion" WHERE id = $1`,
      [coreWorkflowVersionId],
    );

    return { steps, triggers };
  };

  beforeAll(async () => {
    command =
      getAppProviderByClassName<DropKeysWorkflowSchemasDoNotDeclareCommand>(
        'DropKeysWorkflowSchemasDoNotDeclareCommand',
      );

    ({ coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: 'Steps holding keys their schemas do not declare',
    }));

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Manual Trigger',
        type: 'MANUAL',
        settings: { outputSchema: {} },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
    });

    await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'CREATE_RECORD',
    });

    ({ steps: declaredSteps, triggers: declaredTriggers } =
      await readVersion());

    const legacySteps = declaredSteps.map((step) => ({
      ...step,
      __typename: 'WorkflowAction',
      position: { ...step.position, __typename: 'WorkflowStepPosition' },
    }));
    const legacyTriggers = declaredTriggers.map((trigger) => ({
      ...trigger,
      __typename: 'WorkflowTrigger',
    }));

    await global.testDataSource.query(
      `UPDATE core."workflowVersion" SET steps = $2::jsonb, triggers = $3::jsonb WHERE id = $1`,
      [
        coreWorkflowVersionId,
        JSON.stringify(legacySteps),
        JSON.stringify(legacyTriggers),
      ],
    );
  });

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
  });

  it('changes nothing on a dry run', async () => {
    await runCommand({ dryRun: true });

    const { steps, triggers } = await readVersion();

    expect(steps[0]).toHaveProperty('__typename');
    expect(triggers[0]).toHaveProperty('__typename');
  });

  it('drops the undeclared keys and keeps everything else', async () => {
    await runCommand();

    expect(await readVersion()).toEqual({
      steps: declaredSteps,
      triggers: declaredTriggers,
    });
  });
});
