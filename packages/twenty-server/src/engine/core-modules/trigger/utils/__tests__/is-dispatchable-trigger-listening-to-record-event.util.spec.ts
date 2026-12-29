import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type LogicFunctionTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { isDispatchableTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-dispatchable-trigger-listening-to-record-event.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

const PERSON = getFlatObjectMetadataMock({
  id: 'person-id',
  universalIdentifier: 'person-universal-identifier',
  nameSingular: 'person',
});

const PERSON_CREATED_BATCH = { name: 'person.created', objectMetadata: PERSON };

const TARGET: LogicFunctionTriggerTarget = {
  type: 'LOGIC_FUNCTION',
  logicFunctionId: 'logic-function-id',
  logicFunctionUniversalIdentifier: 'logic-function-universal-identifier',
  retryLimit: null,
};

const TRIGGER_BASE = {
  universalIdentifier: 'trigger-universal-identifier',
  applicationId: 'application-id',
  target: TARGET,
};

const buildDatabaseEventTrigger = (
  settings: Extract<
    DispatchableTrigger,
    { type: 'DATABASE_EVENT' }
  >['settings'],
): DispatchableTrigger => ({
  ...TRIGGER_BASE,
  type: 'DATABASE_EVENT',
  settings,
});

describe('isDispatchableTriggerListeningToRecordEvent', () => {
  it.each([
    [
      'its object and action',
      { objectMetadataId: 'person-id', action: 'created' as const },
      true,
    ],
    [
      'another object',
      { objectMetadataId: 'company-id', action: 'created' as const },
      false,
    ],
    [
      'another action',
      { objectMetadataId: 'person-id', action: 'deleted' as const },
      false,
    ],
  ])(
    'should match a trigger row listening to %s on the object and action it stores',
    (_, settings, expected) => {
      expect(
        isDispatchableTriggerListeningToRecordEvent({
          trigger: buildDatabaseEventTrigger(settings),
          workspaceEventBatch: PERSON_CREATED_BATCH,
        }),
      ).toBe(expected);
    },
  );

  it.each([
    ['person.created', true],
    ['person.*', true],
    ['*.created', true],
    ['*.*', true],
    ['company.created', false],
    ['person.updated', false],
  ])(
    'should match a legacy trigger listening to %s on the event name it stores',
    (eventName, expected) => {
      expect(
        isDispatchableTriggerListeningToRecordEvent({
          trigger: buildDatabaseEventTrigger({ eventName }),
          workspaceEventBatch: PERSON_CREATED_BATCH,
        }),
      ).toBe(expected);
    },
  );

  it('should not match a trigger of another type', () => {
    expect(
      isDispatchableTriggerListeningToRecordEvent({
        trigger: {
          ...TRIGGER_BASE,
          type: 'CRON',
          settings: { pattern: '* * * * *' },
        },
        workspaceEventBatch: PERSON_CREATED_BATCH,
      }),
    ).toBe(false);
  });
});
