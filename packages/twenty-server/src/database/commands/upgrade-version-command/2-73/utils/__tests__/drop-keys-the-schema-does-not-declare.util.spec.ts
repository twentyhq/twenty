import {
  workflowActionSchema,
  workflowTriggerSchema,
} from 'twenty-shared/workflow';
import { z } from 'zod';

import { dropKeysTheSchemaDoesNotDeclare } from 'src/database/commands/upgrade-version-command/2-73/utils/drop-keys-the-schema-does-not-declare.util';
import { toSchemaRefusingUndeclaredKeys } from 'src/database/commands/upgrade-version-command/2-73/utils/to-schema-refusing-undeclared-keys.util';

const STEPS_SCHEMA = toSchemaRefusingUndeclaredKeys(
  z.array(workflowActionSchema),
);

const buildFindRecordsStep = (extra: Record<string, unknown> = {}) => ({
  id: '5d6c3a7e-2b1f-4c8a-9e0d-1f2a3b4c5d6e',
  name: 'Find people',
  type: 'FIND_RECORDS',
  valid: true,
  position: { x: 0, y: 0 },
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: false },
      continueOnFailure: { value: false },
    },
    input: {
      objectName: 'person',
      limit: 10,
      filter: {
        recordFilters: [
          {
            id: 'filter-1',
            fieldMetadataId: 'field-1',
            value: 'Acme',
            operand: 'CONTAINS',
            type: 'TEXT',
            label: 'Name',
            displayValue: 'Acme',
          },
        ],
      },
    },
  },
  ...extra,
});

describe('dropKeysTheSchemaDoesNotDeclare', () => {
  it('drops undeclared keys at every depth and leaves a value the schema accepts', () => {
    const steps = [
      {
        ...buildFindRecordsStep({ __typename: 'WorkflowAction' }),
        position: { x: 0, y: 0, __typename: 'WorkflowStepPosition' },
      },
    ];

    const { value, droppedKeyPaths } = dropKeysTheSchemaDoesNotDeclare({
      value: steps,
      schema: STEPS_SCHEMA,
    });

    expect(droppedKeyPaths).toEqual(
      expect.arrayContaining([
        '0.__typename',
        '0.position.__typename',
        '0.settings.input.filter.recordFilters.0.type',
        '0.settings.input.filter.recordFilters.0.label',
        '0.settings.input.filter.recordFilters.0.displayValue',
      ]),
    );
    expect(z.safeParse(STEPS_SCHEMA, value).success).toBe(true);
    expect(steps[0]).toHaveProperty('__typename');
  });

  it('returns the same value when nothing is undeclared', () => {
    const steps = [buildFindRecordsStep()];

    steps[0].settings.input.filter.recordFilters = [];

    const result = dropKeysTheSchemaDoesNotDeclare({
      value: steps,
      schema: STEPS_SCHEMA,
    });

    expect(result.droppedKeyPaths).toEqual([]);
    expect(result.value).toBe(steps);
  });

  it('keeps user-shaped keys and the trigger identity an application sets', () => {
    const triggers = [
      {
        universalIdentifier: '484efebd-6e9a-42dc-ace1-655e5d0e1396',
        name: 'Webhook',
        type: 'WEBHOOK',
        settings: {
          httpMethod: 'POST',
          authentication: null,
          expectedBody: { anyKey: 'kept' },
          outputSchema: { anyKey: { type: 'string' } },
        },
      },
    ];

    const { value, droppedKeyPaths } = dropKeysTheSchemaDoesNotDeclare({
      value: triggers,
      schema: toSchemaRefusingUndeclaredKeys(z.array(workflowTriggerSchema)),
    });

    expect(droppedKeyPaths).toEqual([]);
    expect(value).toBe(triggers);
  });
});
