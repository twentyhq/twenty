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

  describe('trigger filter', () => {
    const databaseEventTriggerWithFilterGroups = (
      stepFilterGroups: Record<string, unknown>[],
    ) => ({
      type: 'DATABASE_EVENT',
      settings: {
        eventName: 'person.updated',
        outputSchema: {},
        filter: { stepFilterGroups, stepFilters: [] },
      },
    });

    it('should accept nested filter groups', () => {
      expect(
        validateWorkflowStepParams({
          trigger: databaseEventTriggerWithFilterGroups([
            { id: 'root', logicalOperator: 'AND' },
            {
              id: 'child',
              logicalOperator: 'OR',
              parentStepFilterGroupId: 'root',
            },
          ]),
          steps: [],
        }),
      ).toEqual([]);
    });

    it('should flag filter groups sharing an id, which would blow up evaluation', () => {
      expect(
        validateWorkflowStepParams({
          trigger: databaseEventTriggerWithFilterGroups([
            { id: 'root', logicalOperator: 'AND' },
            {
              id: 'child',
              logicalOperator: 'OR',
              parentStepFilterGroupId: 'root',
            },
            {
              id: 'child',
              logicalOperator: 'OR',
              parentStepFilterGroupId: 'root',
            },
          ]),
          steps: [],
        }),
      ).toEqual([
        {
          severity: 'error',
          code: 'INVALID_TRIGGER_PARAMS',
          message:
            'Trigger configuration is invalid - settings.filter.stepFilterGroups.2.id: Filter group child is declared more than once',
        },
      ]);
    });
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

  describe('email step body', () => {
    const emailStepWithBody = (body: string, type = 'SEND_EMAIL') => ({
      id: '8d5a0b6c-3f1e-4e4a-9a3b-2f6d1c0e7a11',
      name: 'Send email',
      type,
      valid: true,
      settings: {
        input: { connectedAccountId: '', recipients: {}, body },
        outputSchema: {},
        errorHandlingOptions: {
          retryOnFailure: { value: 0 },
          continueOnFailure: { value: false },
        },
      },
    });

    const bodyIssues = (body: string, type?: string) =>
      validateWorkflowStepParams({
        trigger: undefined,
        steps: [emailStepWithBody(body, type)],
      });

    it('should accept serialized email documents, with or without a schema version', () => {
      const content = [
        { type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] },
      ];

      expect(bodyIssues(JSON.stringify({ type: 'doc', content }))).toEqual([]);
      expect(
        bodyIssues(
          JSON.stringify({ type: 'doc', attrs: { schemaVersion: 1 }, content }),
        ),
      ).toEqual([]);
    });

    it('should accept a blank body, which runs as an empty document', () => {
      expect(bodyIssues('')).toEqual([]);
      expect(bodyIssues('  ', 'DRAFT_EMAIL')).toEqual([]);
    });

    it('should reject HTML and plain text bodies of send and draft steps', () => {
      for (const [body, type] of [
        ['<p>Hi</p>', 'SEND_EMAIL'],
        ['Hi {{trigger.name}},\n\nThanks', 'DRAFT_EMAIL'],
      ] as const) {
        expect(bodyIssues(body, type)).toEqual([
          expect.objectContaining({
            code: 'INVALID_STEP_PARAMS',
            stepId: '8d5a0b6c-3f1e-4e4a-9a3b-2f6d1c0e7a11',
            message: expect.stringContaining(
              'must be a serialized email document',
            ),
          }),
        ]);
      }
    });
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

    it('should block activating an update record step with no field to update', () => {
      const updateRecordInput = {
        objectName: 'company',
        objectRecordId: '{{trigger.id}}',
        objectRecord: { name: 'Acme' },
      };

      expect(
        recordStepIssues({
          type: 'UPDATE_RECORD',
          input: { ...updateRecordInput, fieldsToUpdate: [] },
        }),
      ).toEqual([
        expect.objectContaining({
          code: 'UPDATE_RECORD_MISSING_FIELDS_TO_UPDATE',
        }),
      ]);
      expect(
        recordStepIssues({
          type: 'UPDATE_RECORD',
          input: { ...updateRecordInput, fieldsToUpdate: ['name'] },
        }),
      ).toEqual([]);
    });
  });
});
