import { saveWorkflowStepSchema } from 'src/modules/workflow/workflow-tools/tools/schemas/save-workflow-step.schema';

const FIND_STEP = {
  id: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
  name: 'Find opportunities',
  type: 'FIND_RECORDS',
  valid: true,
  settings: {
    input: { objectName: 'opportunity', limit: 10 },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: false },
      continueOnFailure: { value: false },
    },
  },
};

const NESTED_STEP_ID = '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

describe('saveWorkflowStepSchema', () => {
  it('accepts a step with only step keys', () => {
    expect(saveWorkflowStepSchema.safeParse(FIND_STEP).success).toBe(true);
  });

  it('rejects a step that nests edges and other steps, naming the keys', () => {
    const result = saveWorkflowStepSchema.safeParse({
      ...FIND_STEP,
      edges: [],
      [NESTED_STEP_ID]: { ...FIND_STEP, id: NESTED_STEP_ID },
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        code: 'unrecognized_keys',
        keys: ['edges', NESTED_STEP_ID],
      }),
    ]);
  });
});
