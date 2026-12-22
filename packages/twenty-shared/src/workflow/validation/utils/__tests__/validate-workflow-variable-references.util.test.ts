import { isDefined } from '@/utils';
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

const getIssues = (workflow: ValidatableWorkflow) =>
  validateWorkflowVariableReferences({
    workflow,
    graph: buildWorkflowGraph(workflow),
    stepsById: new Map<string, ValidatableWorkflowStep>(
      (workflow.steps ?? []).map((step) => [step.id, step]),
    ),
  });

const getCodes = (
  workflow: ValidatableWorkflow,
): WorkflowValidationIssueCode[] =>
  getIssues(workflow).map((issue) => issue.code);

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

  it('should suggest the full path when only its beginning is missing', () => {
    const [issue] = getIssues({
      trigger: {
        type: 'DATABASE_EVENT',
        nextStepIds: ['s1'],
        settings: {
          outputSchema: {
            object: { label: 'Person', fieldIdName: 'properties.after.id' },
            fields: { 'properties.after.name': OUTPUT_SCHEMA.name },
            _outputSchemaType: 'RECORD',
          },
        },
      },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: { input: { value: '{{trigger.name}}' } },
        },
      ],
    });

    expect(issue).toMatchObject({
      code: 'VARIABLE_PATH_NOT_FOUND',
      suggestions: ['trigger.properties.after.name'],
    });
  });

  it.each([
    ['s1.items.0.name', []],
    ['s1.items.length', []],
    ['s1.items.[0]', []],
    ['s1.items[0].name', ['s1.items.0.name']],
    ['s1.items.0', ['s1.items.[0]']],
    ['s1.result.0.name', []],
    ['s1.result[0].name', ['s1.result.0.name']],
    ['s1.[First name]', []],
    ['s1.First name', ['s1.[First name]']],
  ])('should only accept %s if a run can read it', (variable, suggestions) => {
    const issues = getIssues({
      trigger: { type: 'MANUAL', nextStepIds: ['s1'] },
      steps: [
        {
          id: 's1',
          type: 'CODE',
          nextStepIds: ['s2'],
          settings: {
            outputSchema: {
              items: { isLeaf: true, type: 'array', label: 'items', value: [] },
              result: {
                isLeaf: true,
                type: 'unknown',
                label: 'result',
                value: null,
              },
              'First name': {
                isLeaf: true,
                type: 'string',
                label: 'First name',
                value: '',
              },
            },
          },
        },
        {
          id: 's2',
          type: 'HTTP_REQUEST',
          settings: { input: { value: `{{${variable}}}` } },
        },
      ],
    });

    expect(issues.flatMap((issue) => issue.suggestions)).toEqual(suggestions);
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
    const filterWith = ({
      stepOutputKey,
      compositeFieldSubFieldName,
    }: {
      stepOutputKey: string;
      compositeFieldSubFieldName?: string;
    }) => ({
      stepFilterGroups: [{ id: 'group-1', logicalOperator: 'AND' }],
      stepFilters: [
        {
          id: 'filter-1',
          type: 'boolean',
          stepOutputKey,
          compositeFieldSubFieldName,
          operand: 'IS',
          value: 'true',
          stepFilterGroupId: 'group-1',
        },
      ],
    });

    const conditionWorkflow = ({
      type,
      stepOutputKey,
    }: {
      type: 'IF_ELSE' | 'FILTER';
      stepOutputKey: string;
    }): ValidatableWorkflow => ({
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
          settings: { input: filterWith({ stepOutputKey }) },
        },
      ],
    });

    it.each(['IF_ELSE', 'FILTER'] as const)(
      'should flag a %s condition whose stepOutputKey is literal text',
      (type) => {
        expect(
          getIssues(conditionWorkflow({ type, stepOutputKey: 'isGoogle' })),
        ).toEqual([
          expect.objectContaining({
            code: 'STEP_FILTER_NOT_A_VARIABLE',
            stepId: 'condition',
            message: expect.stringContaining(
              'compared as the literal text "isGoogle", not read from a variable',
            ),
          }),
        ]);
        expect(
          getIssues(
            conditionWorkflow({ type, stepOutputKey: 'is {{code.isGoogle}}' }),
          ),
        ).toEqual([
          expect.objectContaining({ code: 'STEP_FILTER_NOT_A_VARIABLE' }),
        ]);
      },
    );

    it.each(['IF_ELSE', 'FILTER'] as const)(
      'should accept a %s condition on a variable or one not filled in yet',
      (type) => {
        expect(
          getIssues(
            conditionWorkflow({ type, stepOutputKey: '{{code.isGoogle}}' }),
          ),
        ).toEqual([]);
        expect(
          getIssues(conditionWorkflow({ type, stepOutputKey: '' })),
        ).toEqual([]);
      },
    );

    const triggerFilterWorkflow = ({
      type,
      eventName,
      stepOutputKey,
    }: {
      type: 'DATABASE_EVENT' | 'APP_EVENT';
      eventName?: string;
      stepOutputKey: string;
    }): ValidatableWorkflow => ({
      trigger: {
        type,
        nextStepIds: [],
        settings: {
          eventName,
          outputSchema: {},
          filter: filterWith({ stepOutputKey }),
        },
      },
      steps: [],
    });

    it.each([
      [
        'DATABASE_EVENT',
        'company.created',
        '"{{trigger.properties.after.city}}"',
      ],
      [
        'DATABASE_EVENT',
        'company.deleted',
        '"{{trigger.properties.before.city}}"',
      ],
      ['APP_EVENT', undefined, '"{{trigger.properties.city}}"'],
    ] as const)(
      'should point a literal %s %s trigger filter to where its fields live',
      (type, eventName, expectedVariable) => {
        expect(
          getIssues(
            triggerFilterWorkflow({ type, eventName, stepOutputKey: 'city' }),
          ),
        ).toEqual([
          expect.objectContaining({
            code: 'STEP_FILTER_NOT_A_VARIABLE',
            message: expect.stringContaining(expectedVariable),
          }),
        ]);
      },
    );

    describe('filter conditions on a composite sub-field', () => {
      const subFieldConditionWorkflow = ({
        stepOutputKey,
        compositeFieldSubFieldName,
      }: {
        stepOutputKey: string;
        compositeFieldSubFieldName?: string;
      }): ValidatableWorkflow => ({
        trigger: {
          type: 'DATABASE_EVENT',
          nextStepIds: ['condition'],
          settings: { eventName: 'opportunity.created', outputSchema: {} },
        },
        steps: [
          {
            id: 'condition',
            name: 'Big deal',
            type: 'IF_ELSE',
            settings: {
              input: filterWith({ stepOutputKey, compositeFieldSubFieldName }),
            },
          },
        ],
      });

      it('should flag a condition naming a sub-field its variable does not end on', () => {
        expect(
          getIssues(
            subFieldConditionWorkflow({
              stepOutputKey: '{{trigger.properties.after.amount}}',
              compositeFieldSubFieldName: 'amountMicros',
            }),
          ),
        ).toEqual([
          expect.objectContaining({
            code: 'STEP_FILTER_SUB_FIELD_NOT_IN_VARIABLE',
            stepId: 'condition',
            message: expect.stringContaining(
              'set stepOutputKey to "{{trigger.properties.after.amount.amountMicros}}"',
            ),
          }),
        ]);
      });

      it('should accept a condition whose variable ends on the sub-field it names, or names none', () => {
        expect(
          getIssues(
            subFieldConditionWorkflow({
              stepOutputKey: '{{trigger.properties.after.amount.amountMicros}}',
              compositeFieldSubFieldName: 'amountMicros',
            }),
          ),
        ).toEqual([]);
        expect(
          getIssues(
            subFieldConditionWorkflow({
              stepOutputKey: '{{trigger.properties.after.amount}}',
            }),
          ),
        ).toEqual([]);
      });

      it('should flag the same mismatch in a trigger filter', () => {
        expect(
          getCodes({
            trigger: {
              type: 'DATABASE_EVENT',
              nextStepIds: [],
              settings: {
                eventName: 'person.created',
                outputSchema: {},
                filter: filterWith({
                  stepOutputKey: '{{trigger.properties.after.createdBy}}',
                  compositeFieldSubFieldName: 'source',
                }),
              },
            },
            steps: [],
          }),
        ).toEqual(['STEP_FILTER_SUB_FIELD_NOT_IN_VARIABLE']);
      });
    });
  });

  describe('filter operands', () => {
    const triggerConditionWorkflow = (stepFilter: {
      type: string;
      operand: string;
      compositeFieldSubFieldName?: string;
    }): ValidatableWorkflow => ({
      trigger: {
        type: 'DATABASE_EVENT',
        nextStepIds: [],
        settings: {
          eventName: 'opportunity.created',
          outputSchema: {},
          filter: {
            stepFilterGroups: [{ id: 'group-1', logicalOperator: 'AND' }],
            stepFilters: [
              {
                id: 'filter-1',
                stepOutputKey: isDefined(stepFilter.compositeFieldSubFieldName)
                  ? `{{trigger.properties.after.field.${stepFilter.compositeFieldSubFieldName}}}`
                  : '{{trigger.properties.after.field}}',
                value: '',
                stepFilterGroupId: 'group-1',
                ...stepFilter,
              },
            ],
          },
        },
      },
      steps: [],
    });

    it.each([
      ['RELATION', 'IS_NOT_NULL'],
      ['UUID', 'isNotNull'],
      ['SELECT', 'CONTAINS'],
      ['TEXT', 'IS_AFTER'],
      ['EMAILS', 'IS'],
    ])(
      'should flag a %s condition compared with %s, which it does not support',
      (type, operand) => {
        expect(getIssues(triggerConditionWorkflow({ type, operand }))).toEqual([
          expect.objectContaining({
            code: 'STEP_FILTER_OPERAND_NOT_SUPPORTED',
            stepId: 'trigger',
            message: expect.stringContaining(
              `which a ${type} condition does not support: use one of`,
            ),
          }),
        ]);
      },
    );

    it.each([
      ['RELATION', 'IS_NOT_EMPTY', undefined],
      ['UUID', 'isNotEmpty', undefined],
      ['EMAILS', 'CONTAINS', undefined],
      ['CURRENCY', 'GREATER_THAN_OR_EQUAL', 'amountMicros'],
      ['ACTOR', 'IS', 'source'],
      ['unknown', 'CONTAINS', undefined],
    ])(
      'should accept a %s condition compared with %s',
      (type, operand, compositeFieldSubFieldName) => {
        expect(
          getIssues(
            triggerConditionWorkflow({
              type,
              operand,
              compositeFieldSubFieldName,
            }),
          ),
        ).toEqual([]);
      },
    );

    it('should judge a composite sub-field by its own operands', () => {
      expect(
        getCodes(
          triggerConditionWorkflow({
            type: 'CURRENCY',
            operand: 'GREATER_THAN_OR_EQUAL',
            compositeFieldSubFieldName: 'currencyCode',
          }),
        ),
      ).toEqual(['STEP_FILTER_OPERAND_NOT_SUPPORTED']);
    });
  });

  describe('trigger filter', () => {
    const buildWorkflowWithTriggerFilter = (
      stepOutputKey: string,
    ): ValidatableWorkflow => ({
      trigger: {
        type: 'DATABASE_EVENT',
        name: 'Record is created',
        nextStepIds: ['s1'],
        settings: {
          outputSchema: OUTPUT_SCHEMA,
          filter: {
            stepFilterGroups: [{ id: 'g1', logicalOperator: 'AND' }],
            stepFilters: [
              {
                id: 'f1',
                type: 'TEXT',
                stepOutputKey,
                operand: 'IS',
                value: 'John',
                stepFilterGroupId: 'g1',
              },
            ],
          },
        },
      },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: { outputSchema: OUTPUT_SCHEMA },
        },
      ],
    });

    it('should accept a path found in the trigger output schema', () => {
      expect(
        getCodes(buildWorkflowWithTriggerFilter('{{trigger.name}}')),
      ).toEqual([]);
    });

    it('should flag a path missing from the trigger output schema', () => {
      const workflow = buildWorkflowWithTriggerFilter('{{trigger.isGoogle}}');
      const [issue] = validateWorkflowVariableReferences({
        workflow,
        graph: buildWorkflowGraph(workflow),
        stepsById: new Map(
          (workflow.steps ?? []).map((step) => [step.id, step]),
        ),
      });

      expect(issue).toMatchObject({
        code: 'VARIABLE_PATH_NOT_FOUND',
        stepId: 'trigger',
        path: 'trigger.isGoogle',
      });
      expect(issue?.message).toContain('Record is created');
    });

    it('should flag a reference to a step, which runs after the trigger', () => {
      expect(getCodes(buildWorkflowWithTriggerFilter('{{s1.name}}'))).toEqual([
        'VARIABLE_NOT_UPSTREAM',
      ]);
    });
  });

  describe('large workflows', () => {
    const selfReferencingWorkflow = ({
      paths,
      outputSchema,
    }: {
      paths: string[];
      outputSchema: Record<string, unknown>;
    }): ValidatableWorkflow => ({
      trigger: { type: 'MANUAL', nextStepIds: ['s1'] },
      steps: [
        {
          id: 's1',
          type: 'HTTP_REQUEST',
          settings: {
            input: { values: paths.map((path) => `{{s1.${path}}}`) },
            outputSchema,
          },
        },
      ],
    });

    it('should flag every broken path but only suggest paths for the first ones', () => {
      const issues = getIssues(
        selfReferencingWorkflow({
          paths: Array.from({ length: 150 }, (_, index) => `naem${index % 10}`),
          outputSchema: OUTPUT_SCHEMA,
        }),
      );

      expect(issues).toHaveLength(150);
      expect(
        issues.every((issue) => issue.code === 'VARIABLE_PATH_NOT_FOUND'),
      ).toBe(true);
      expect(
        issues.filter((issue) => isDefined(issue.availablePaths)),
      ).toHaveLength(100);
      expect(issues[0]?.suggestions).toEqual(['s1.name']);
      expect(issues[149]?.hint).toBeUndefined();
    });

    it('should check long paths against a large schema quickly', () => {
      const startedAt = performance.now();
      const issues = getIssues(
        selfReferencingWorkflow({
          paths: [
            Array.from({ length: 100_000 }, () => 'a').join('.'),
            'b'.repeat(100_000),
          ],
          outputSchema: {
            fields: Object.fromEntries(
              Array.from({ length: 20 }, (_, index) => [
                `${index}${'c'.repeat(100_000)}`,
                { isLeaf: true, type: 'TEXT', label: 'Field', value: '' },
              ]),
            ),
            _outputSchemaType: 'RECORD',
          },
        }),
      );

      expect(issues.map((issue) => issue.code)).toEqual([
        'VARIABLE_PATH_NOT_FOUND',
        'VARIABLE_PATH_NOT_FOUND',
      ]);
      expect(performance.now() - startedAt).toBeLessThan(5_000);
    });

    it('should check many variables against a wide schema quickly', () => {
      const startedAt = performance.now();
      const issues = getIssues(
        selfReferencingWorkflow({
          paths: Array.from({ length: 20_000 }, (_, index) => `group${index}`),
          outputSchema: {
            fields: Object.fromEntries(
              Array.from({ length: 20_000 }, (_, index) => [
                `group${index}.name`,
                { isLeaf: true, type: 'TEXT', label: 'Field', value: '' },
              ]),
            ),
            _outputSchemaType: 'RECORD',
          },
        }),
      );

      expect(issues).toEqual([]);
      expect(performance.now() - startedAt).toBeLessThan(5_000);
    });
  });
});
