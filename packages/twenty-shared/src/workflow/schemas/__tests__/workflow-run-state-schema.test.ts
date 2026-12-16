import { workflowRunStateSchema } from '../workflow-run-state-schema';

const STEP_ID = '5f0f7f3a-6d7e-4a0b-9a51-2d6c7c1e9b10';

const parseRunSteps = (orderBy: Record<string, unknown>) =>
  workflowRunStateSchema.shape.flow.shape.steps.safeParse([
    {
      id: STEP_ID,
      name: 'Find companies',
      type: 'FIND_RECORDS',
      valid: true,
      settings: {
        input: { objectName: 'company', orderBy },
        outputSchema: {},
        errorHandlingOptions: {
          retryOnFailure: { value: 0 },
          continueOnFailure: { value: false },
        },
      },
    },
  ]);

describe('workflowRunStateSchema', () => {
  it('should refuse a run step holding a key its step schema does not declare', () => {
    expect(
      parseRunSteps({
        gqlOperationOrderBy: [{ name: 'AscNullsLast' }],
        recordSorts: [{ fieldMetadataId: 'field-id', direction: 'ASC' }],
      }).success,
    ).toBe(false);
  });

  it('should still refuse a past run whose find records sort is invalid', () => {
    expect(
      parseRunSteps({
        recordSorts: [{ fieldMetadataId: 'field-id', direction: 'SIDEWAYS' }],
      }).success,
    ).toBe(false);
  });

  it('should load a past run whose email step kept a legacy string body', () => {
    for (const body of ['', '<p>Hi {{trigger.name}}</p>']) {
      expect(
        workflowRunStateSchema.shape.flow.shape.steps.safeParse([
          {
            id: STEP_ID,
            name: 'Send email',
            type: 'SEND_EMAIL',
            valid: true,
            settings: {
              input: { connectedAccountId: '', recipients: {}, body },
              outputSchema: {},
              errorHandlingOptions: {
                retryOnFailure: { value: 0 },
                continueOnFailure: { value: false },
              },
            },
          },
        ]).success,
      ).toBe(true);
    }
  });
});
