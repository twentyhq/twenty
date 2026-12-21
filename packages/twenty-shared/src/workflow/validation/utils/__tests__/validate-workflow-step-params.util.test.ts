import { type ValidatableWorkflow } from '@/workflow/validation/types/WorkflowValidation';
import { validateWorkflowStepParams } from '../validate-workflow-step-params.util';

describe('validateWorkflowStepParams', () => {
  it('should return no issues when there is no trigger and no steps', () => {
    const workflow: ValidatableWorkflow = {
      trigger: undefined,
      steps: undefined,
    };

    expect(validateWorkflowStepParams(workflow)).toEqual([]);
  });

  it('should flag an invalid trigger configuration', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'NOT_A_REAL_TRIGGER' },
      steps: [],
    };

    const issues = validateWorkflowStepParams(workflow);

    expect(
      issues.some((issue) => issue.code === 'INVALID_TRIGGER_PARAMS'),
    ).toBe(true);
  });

  it('should flag an invalid step configuration with its step id', () => {
    const workflow: ValidatableWorkflow = {
      trigger: undefined,
      steps: [{ id: 'step-1', type: 'NOT_A_REAL_ACTION' }],
    };

    const issues = validateWorkflowStepParams(workflow);

    expect(
      issues.some(
        (issue) =>
          issue.code === 'INVALID_STEP_PARAMS' && issue.stepId === 'step-1',
      ),
    ).toBe(true);
  });

  describe('fieldsToUpdate', () => {
    const recordStepWithInput = ({
      type,
      input,
    }: {
      type: string;
      input: object;
    }) => ({
      id: '2b7c4e1a-5d3f-4a8b-9c6e-1f0a2d3b4c5e',
      name: 'Record step',
      type,
      valid: true,
      settings: {
        input,
        outputSchema: {},
        errorHandlingOptions: {
          retryOnFailure: { value: 0 },
          continueOnFailure: { value: false },
        },
      },
    });

    const recordStepIssues = ({
      type,
      input,
    }: {
      type: string;
      input: object;
    }) =>
      validateWorkflowStepParams({
        trigger: undefined,
        steps: [recordStepWithInput({ type, input })],
      });

    it('should refuse fieldsToUpdate on create and upsert record steps, empty or not', () => {
      for (const fieldsToUpdate of [['name'], []]) {
        for (const type of ['CREATE_RECORD', 'UPSERT_RECORD']) {
          expect(
            recordStepIssues({
              type,
              input: {
                objectName: 'company',
                objectRecord: { name: 'Acme' },
                fieldsToUpdate,
              },
            }),
          ).toEqual([
            expect.objectContaining({
              code: 'INVALID_STEP_PARAMS',
              message: expect.stringContaining(
                'Step "Record step" configuration is invalid - settings.input: Unrecognized key: "fieldsToUpdate"',
              ),
            }),
          ]);
        }
      }
    });

    it('should accept create and upsert record steps without fieldsToUpdate', () => {
      for (const type of ['CREATE_RECORD', 'UPSERT_RECORD']) {
        expect(
          recordStepIssues({
            type,
            input: { objectName: 'company', objectRecord: { name: 'Acme' } },
          }),
        ).toEqual([]);
      }
    });
  });
});
