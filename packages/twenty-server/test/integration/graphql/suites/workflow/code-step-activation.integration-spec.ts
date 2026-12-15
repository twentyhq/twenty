import request from 'supertest';
import {
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';

const client = request(`http://localhost:${APP_PORT}`);

const VALID_SOURCE =
  'export const main = async (params: { name: string }) => {\n  return { greeting: `Hello ${params.name}` };\n};\n';

// The shape agents produced in the workflow-building eval: the closing `};` of `main` left off
const SOURCE_MISSING_CLOSING_BRACE =
  'export const main = async (params: { name: string }) => {\n  return { greeting: `Hello ${params.name}` };\n';

type CodeStep = {
  id: string;
  type: string;
  settings: {
    input: { code: string; logicFunctionInput: Record<string, unknown> };
  } & Record<string, unknown>;
};

const activateVersion = (coreWorkflowVersionId: string) =>
  client
    .post('/graphql')
    .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
    .send({
      query: `
        mutation ActivateCoreWorkflowVersion($coreWorkflowVersionId: UUID!) {
          activateCoreWorkflowVersion(coreWorkflowVersionId: $coreWorkflowVersionId)
        }
      `,
      variables: { coreWorkflowVersionId },
    });

describe('Code step activation (e2e)', () => {
  let coreWorkflowId: string;
  let coreWorkflowVersionId: string;
  let codeStep: CodeStep;

  beforeAll(async () => {
    const createdCoreWorkflow = await createCoreWorkflow({
      name: 'Code step activation test',
    });

    coreWorkflowId = createdCoreWorkflow.coreWorkflowId;
    coreWorkflowVersionId = createdCoreWorkflow.coreWorkflowVersionId;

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

    codeStep = await createCoreWorkflowVersionStep<CodeStep>({
      coreWorkflowVersionId,
      stepType: 'CODE',
    });
  });

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
  });

  const withSource = (code: string): Record<string, unknown> => ({
    ...codeStep,
    settings: {
      ...codeStep.settings,
      input: { ...codeStep.settings.input, code },
    },
  });

  it('should keep a draft whose code does not compile editable', async () => {
    await expect(
      updateCoreWorkflowVersionStep({
        coreWorkflowVersionId,
        step: withSource(SOURCE_MISSING_CLOSING_BRACE),
      }),
    ).resolves.toBeUndefined();
  });

  it('should refuse to activate it, naming the step and the build error', async () => {
    const response = await activateVersion(coreWorkflowVersionId);

    expect(response.body.errors).toBeDefined();
    expect(response.body.errors[0].extensions.subCode).toBe(
      'NON_ACTIVABLE_WORKFLOW_VERSION',
    );
    expect(response.body.errors[0].message).toMatch(/does not compile/);
    expect(response.body.errors[0].message).toMatch(/Unexpected end of file/);
  });

  it('should activate once the code compiles', async () => {
    await updateCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      step: withSource(VALID_SOURCE),
    });

    const response = await activateVersion(coreWorkflowVersionId);

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.activateCoreWorkflowVersion).toBe(true);
  });
});
