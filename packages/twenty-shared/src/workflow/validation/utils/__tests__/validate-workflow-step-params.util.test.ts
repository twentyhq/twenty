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

  describe('step filter left operand', () => {
    const CONDITION_STEP_ID = '3f2b8c1e-6d4a-4b7e-9c2f-1a5e8d7b6c40';

    const stepFilterInput = (stepOutputKey: string) => ({
      stepFilterGroups: [{ id: 'group-1', logicalOperator: 'AND' }],
      stepFilters: [
        {
          id: 'filter-1',
          type: 'boolean',
          stepOutputKey,
          operand: 'IS',
          value: 'true',
          stepFilterGroupId: 'group-1',
        },
      ],
    });

    const IF_ELSE_BRANCHES = [
      { id: 'if', nextStepIds: [], filterGroupId: 'group-1' },
      { id: 'else', nextStepIds: [] },
    ];

    const conditionStep = ({
      type,
      stepOutputKey,
    }: {
      type: 'IF_ELSE' | 'FILTER';
      stepOutputKey: string;
    }) => {
      const input =
        type === 'IF_ELSE'
          ? { ...stepFilterInput(stepOutputKey), branches: IF_ELSE_BRANCHES }
          : stepFilterInput(stepOutputKey);

      return {
        id: CONDITION_STEP_ID,
        name: 'Is Google',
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
      };
    };

    const filterStepIssues = ({
      type,
      stepOutputKey,
    }: {
      type: 'IF_ELSE' | 'FILTER';
      stepOutputKey: string;
    }) =>
      validateWorkflowStepParams({
        trigger: undefined,
        steps: [conditionStep({ type, stepOutputKey })],
      });

    it.each(['IF_ELSE', 'FILTER'] as const)(
      'should flag a %s condition whose stepOutputKey is not a variable',
      (type) => {
        expect(
          filterStepIssues({
            type,
            stepOutputKey: 'is {{code-step.isGoogle}}',
          }),
        ).toHaveLength(1);
        expect(filterStepIssues({ type, stepOutputKey: 'isGoogle' })).toEqual([
          expect.objectContaining({
            code: 'STEP_FILTER_NOT_A_VARIABLE',
            stepId: CONDITION_STEP_ID,
            message: expect.stringContaining('"{{stepId.isGoogle}}"'),
          }),
        ]);
      },
    );

    it.each(['IF_ELSE', 'FILTER'] as const)(
      'should accept a %s condition on a variable or a condition not filled in yet',
      (type) => {
        expect(
          filterStepIssues({ type, stepOutputKey: '{{code-step.isGoogle}}' }),
        ).toEqual([]);
        expect(filterStepIssues({ type, stepOutputKey: '' })).toEqual([]);
      },
    );

    it('should flag a trigger filter whose stepOutputKey is not a variable', () => {
      const databaseEventTrigger = (stepOutputKey: string) => ({
        type: 'DATABASE_EVENT',
        settings: {
          eventName: 'person.created',
          outputSchema: {},
          filter: stepFilterInput(stepOutputKey),
        },
      });

      const triggerIssues = (stepOutputKey: string) =>
        validateWorkflowStepParams({
          trigger: databaseEventTrigger(stepOutputKey),
          steps: [],
        });

      expect(triggerIssues('properties.after.city')).toEqual([
        expect.objectContaining({
          code: 'STEP_FILTER_NOT_A_VARIABLE',
          message: expect.stringContaining(
            '"{{trigger.properties.after.city}}"',
          ),
        }),
      ]);
      expect(triggerIssues('{{trigger.properties.after.city}}')).toEqual([]);
    });
  });
});
