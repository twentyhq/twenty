import {
  type ValidatableWorkflow,
  type ValidatableWorkflowStep,
  type WorkflowValidationIssueCode,
} from '@/workflow/validation/types/WorkflowValidation';
import { buildWorkflowGraph } from '../build-workflow-graph.util';
import { validateWorkflowVariableReferences } from '../validate-workflow-variable-references.util';

const OUTPUT_SCHEMA = {
  name: { isLeaf: true, type: 'string', label: 'name', value: 'John' },
};

const getCodes = (
  workflow: ValidatableWorkflow,
): WorkflowValidationIssueCode[] => {
  const steps = workflow.steps ?? [];

  return validateWorkflowVariableReferences({
    workflow,
    graph: buildWorkflowGraph(workflow),
    stepsById: new Map<string, ValidatableWorkflowStep>(
      steps.map((step) => [step.id, step]),
    ),
  }).map((issue) => issue.code);
};

describe('validateWorkflowVariableReferences', () => {
  it('should only check the inputs of a CODE step, not its source', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'MANUAL', nextStepIds: ['s1'] },
      steps: [
        {
          id: 's1',
          type: 'CODE',
          settings: {
            input: {
              code: 'export const main = () => ({ text: "{{customer.name}}" });',
              logicFunctionInput: { value: '{{unknown.name}}' },
            },
          },
        },
      ],
    };

    expect(getCodes(workflow)).toEqual(['VARIABLE_UNKNOWN_STEP']);
  });

  it('should return no issues for a valid upstream reference that resolves', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'MANUAL', nextStepIds: ['s1'] },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          nextStepIds: ['s2'],
          settings: { outputSchema: OUTPUT_SCHEMA },
        },
        {
          id: 's2',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{s1.name}}' } },
        },
      ],
    };

    expect(getCodes(workflow)).toEqual([]);
  });

  it('should flag a variable with an invalid path', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'MANUAL', nextStepIds: ['s1'] },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{.}}' } },
        },
      ],
    };

    expect(getCodes(workflow)).toContain('VARIABLE_INVALID_PATH');
  });

  it('should flag a reference to an unknown step', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'MANUAL', nextStepIds: ['s1'] },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{ghost.name}}' } },
        },
      ],
    };

    expect(getCodes(workflow)).toContain('VARIABLE_UNKNOWN_STEP');
  });

  it('should flag a reference to a step that does not run before it', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'MANUAL', nextStepIds: ['s1', 's2'] },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{s2.name}}' } },
        },
        {
          id: 's2',
          type: 'HTTP_REQUEST',
          settings: { outputSchema: OUTPUT_SCHEMA },
        },
      ],
    };

    expect(getCodes(workflow)).toContain('VARIABLE_NOT_UPSTREAM');
  });

  it('should flag an upstream reference whose path is not found in the output schema', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'MANUAL', nextStepIds: ['s1'] },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          nextStepIds: ['s2'],
          settings: { outputSchema: OUTPUT_SCHEMA },
        },
        {
          id: 's2',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{s1.unknownField}}' } },
        },
      ],
    };

    expect(getCodes(workflow)).toContain('VARIABLE_PATH_NOT_FOUND');
  });

  it('should resolve a valid trigger reference against the trigger output schema', () => {
    const workflow: ValidatableWorkflow = {
      trigger: {
        type: 'MANUAL',
        nextStepIds: ['s1'],
        settings: { outputSchema: OUTPUT_SCHEMA },
      },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{trigger.name}}' } },
        },
      ],
    };

    expect(getCodes(workflow)).toEqual([]);
  });

  it('should flag an invalid path in the trigger output schema', () => {
    const workflow: ValidatableWorkflow = {
      trigger: {
        type: 'MANUAL',
        nextStepIds: ['s1'],
        settings: { outputSchema: OUTPUT_SCHEMA },
      },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{trigger.unknownField}}' } },
        },
      ],
    };

    expect(getCodes(workflow)).toContain('VARIABLE_PATH_NOT_FOUND');
  });

  it('should not flag a self-reference as not-upstream', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'MANUAL', nextStepIds: ['s1'] },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: {
            input: { value: '{{s1.name}}' },
            outputSchema: OUTPUT_SCHEMA,
          },
        },
      ],
    };

    expect(getCodes(workflow)).not.toContain('VARIABLE_NOT_UPSTREAM');
  });

  // Regression: a trigger reference must never be flagged as not-upstream, even
  // when the trigger has no outgoing connections (so it is not in any ancestor set).
  it('should not flag a trigger reference as not-upstream when the trigger is disconnected', () => {
    const workflow: ValidatableWorkflow = {
      trigger: { type: 'MANUAL' },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{trigger.foo}}' } },
        },
      ],
    };

    expect(getCodes(workflow)).toEqual([]);
  });

  describe('filter conditions', () => {
    const filterWith = (stepOutputKey: string) => ({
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

    const getIssues = (workflow: ValidatableWorkflow) =>
      validateWorkflowVariableReferences({
        workflow,
        graph: buildWorkflowGraph(workflow),
        stepsById: new Map<string, ValidatableWorkflowStep>(
          (workflow.steps ?? []).map((step) => [step.id, step]),
        ),
      });

    const conditionWorkflow = (
      type: 'IF_ELSE' | 'FILTER',
      stepOutputKey: string,
    ): ValidatableWorkflow => ({
      trigger: { type: 'MANUAL', nextStepIds: ['code'] },
      steps: [
        {
          id: 'code',
          type: 'CODE',
          nextStepIds: ['condition'],
          settings: {
            outputSchema: {
              isGoogle: { isLeaf: true, type: 'boolean', label: 'isGoogle' },
            },
          },
        },
        {
          id: 'condition',
          name: 'Is Google',
          type,
          settings: { input: filterWith(stepOutputKey) },
        },
      ],
    });

    it.each(['IF_ELSE', 'FILTER'] as const)(
      'should flag a %s condition whose stepOutputKey is literal text',
      (type) => {
        expect(getIssues(conditionWorkflow(type, 'isGoogle'))).toEqual([
          expect.objectContaining({
            code: 'STEP_FILTER_NOT_A_VARIABLE',
            stepId: 'condition',
            message: expect.stringContaining(
              'compared as the literal text "isGoogle", not read from a variable',
            ),
          }),
        ]);
        expect(
          getIssues(conditionWorkflow(type, 'is {{code.isGoogle}}')),
        ).toEqual([
          expect.objectContaining({ code: 'STEP_FILTER_NOT_A_VARIABLE' }),
        ]);
      },
    );

    it.each(['IF_ELSE', 'FILTER'] as const)(
      'should accept a %s condition on a variable or one not filled in yet',
      (type) => {
        expect(getIssues(conditionWorkflow(type, '{{code.isGoogle}}'))).toEqual(
          [],
        );
        expect(getIssues(conditionWorkflow(type, ''))).toEqual([]);
      },
    );

    const RECORD_EVENT_OUTPUT_SCHEMA = {
      properties: {
        isLeaf: false,
        value: {
          after: {
            isLeaf: false,
            value: {
              city: { isLeaf: true, type: 'string', label: 'City' },
            },
          },
        },
      },
    };

    const triggerFilterWorkflow = ({
      type,
      stepOutputKey,
      outputSchema = {},
    }: {
      type: 'DATABASE_EVENT' | 'APP_EVENT';
      stepOutputKey: string;
      outputSchema?: unknown;
    }): ValidatableWorkflow => ({
      trigger: {
        type,
        nextStepIds: [],
        settings: { outputSchema, filter: filterWith(stepOutputKey) },
      },
      steps: [],
    });

    it.each([
      ['DATABASE_EVENT', '"{{trigger.properties.after.city}}"'],
      ['APP_EVENT', '"{{trigger.properties.city}}"'],
    ] as const)(
      'should point a literal %s trigger filter to where its fields live',
      (type, expectedVariable) => {
        expect(
          getIssues(triggerFilterWorkflow({ type, stepOutputKey: 'city' })),
        ).toEqual([
          expect.objectContaining({
            code: 'STEP_FILTER_NOT_A_VARIABLE',
            message: expect.stringContaining(expectedVariable),
          }),
        ]);
      },
    );

    it('should check trigger filter variables against the trigger output', () => {
      const issueCodes = (stepOutputKey: string) =>
        getIssues(
          triggerFilterWorkflow({
            type: 'DATABASE_EVENT',
            stepOutputKey,
            outputSchema: RECORD_EVENT_OUTPUT_SCHEMA,
          }),
        ).map((issue) => issue.code);

      expect(issueCodes('{{trigger.properties.after.city}}')).toEqual([]);
      expect(issueCodes('{{trigger.city}}')).toEqual([
        'VARIABLE_PATH_NOT_FOUND',
      ]);
      expect(issueCodes('{{code.isGoogle}}')).toEqual([
        'VARIABLE_NOT_UPSTREAM',
      ]);
    });
  });
});
