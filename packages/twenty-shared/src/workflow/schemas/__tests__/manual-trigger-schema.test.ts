import { workflowManualTriggerSchema } from '../manual-trigger-schema';

const currentRecordNameIsSet = {
  type: 'FIELD',
  record: 'currentRecord',
  fieldUniversalIdentifier: 'company-name',
};

const buildTrigger = (settings: Record<string, unknown>) => ({
  name: 'Launch manually',
  type: 'MANUAL',
  position: { x: 0, y: 0 },
  nextStepIds: [],
  settings: { outputSchema: {}, ...settings },
});

describe('workflowManualTriggerSchema', () => {
  it('accepts a visibility rule with SINGLE_RECORD availability', () => {
    const result = workflowManualTriggerSchema.safeParse(
      buildTrigger({
        availability: { type: 'SINGLE_RECORD', objectNameSingular: 'company' },
        conditionalAvailability: currentRecordNameIsSet,
      }),
    );

    expect(result.success).toBe(true);
  });

  it.each([
    [
      'GLOBAL availability',
      { type: 'GLOBAL' },
      currentRecordNameIsSet,
      'only supported with SINGLE_RECORD availability',
    ],
    [
      'BULK_RECORDS availability',
      { type: 'BULK_RECORDS', objectNameSingular: 'company' },
      currentRecordNameIsSet,
      'only supported with SINGLE_RECORD availability',
    ],
    [
      'an unknown variable',
      { type: 'SINGLE_RECORD', objectNameSingular: 'company' },
      { ...currentRecordNameIsSet, record: 'unknownVariable' },
      'unknownVariable',
    ],
  ])(
    'refuses a visibility rule with %s',
    (_, availability, conditionalAvailability, expectedMessage) => {
      const result = workflowManualTriggerSchema.safeParse(
        buildTrigger({ availability, conditionalAvailability }),
      );

      expect(result.success).toBe(false);
      expect(result.error?.issues).toEqual([
        expect.objectContaining({
          path: ['settings', 'conditionalAvailability'],
          message: expect.stringContaining(expectedMessage),
        }),
      ]);
    },
  );
});
