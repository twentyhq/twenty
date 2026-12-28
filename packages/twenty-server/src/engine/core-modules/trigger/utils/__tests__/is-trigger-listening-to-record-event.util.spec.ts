import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { isTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-trigger-listening-to-record-event.util';

const TRIGGER_BASE = {
  universalIdentifier: 'trigger-universal-identifier',
  applicationId: 'application-id',
  target: {
    type: 'LOGIC_FUNCTION' as const,
    logicFunctionId: 'logic-function-id',
    retryLimit: null,
  },
};

const buildDatabaseEventTrigger = (eventName: string): DispatchableTrigger => ({
  ...TRIGGER_BASE,
  type: 'DATABASE_EVENT',
  settings: { eventName },
});

describe('isTriggerListeningToRecordEvent', () => {
  it.each([
    ['person.created', true],
    ['*.created', true],
    ['person.*', true],
    ['*.*', true],
    ['person.updated', false],
    ['company.created', false],
  ])(
    'should say whether a trigger on %s listens to person.created',
    (triggerEventName, expected) => {
      expect(
        isTriggerListeningToRecordEvent(
          buildDatabaseEventTrigger(triggerEventName),
          'person.created',
        ),
      ).toBe(expected);
    },
  );

  it('should never listen through a cron or an app event trigger', () => {
    const triggers: DispatchableTrigger[] = [
      { ...TRIGGER_BASE, type: 'CRON', settings: { pattern: '* * * * *' } },
      {
        ...TRIGGER_BASE,
        type: 'APP_EVENT',
        settings: { eventUniversalIdentifier: 'event-universal-identifier' },
      },
    ];

    for (const trigger of triggers) {
      expect(isTriggerListeningToRecordEvent(trigger, 'person.created')).toBe(
        false,
      );
    }
  });
});
