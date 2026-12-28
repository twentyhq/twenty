import { type TriggerSettings } from 'twenty-shared/application';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { isTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-trigger-listening-to-record-event.util';

const TRIGGER_BASE = {
  universalIdentifier: 'trigger-universal-identifier',
  applicationId: 'application-id',
  target: {
    type: 'LOGIC_FUNCTION' as const,
    logicFunctionId: 'logic-function-id',
    logicFunctionUniversalIdentifier: 'logic-function-universal-identifier',
    retryLimit: null,
  },
};

const buildDatabaseEventTrigger = (
  settings: TriggerSettings<'DATABASE_EVENT'>,
): DispatchableTrigger => ({
  ...TRIGGER_BASE,
  type: 'DATABASE_EVENT',
  settings,
});

const PERSON_CREATED = {
  objectMetadataId: 'person-id',
  action: 'created' as const,
};

describe('isTriggerListeningToRecordEvent', () => {
  it.each<[string, TriggerSettings<'DATABASE_EVENT'>, boolean]>([
    ['the object and the action', PERSON_CREATED, true],
    ['the action on any object', { action: 'created' }, true],
    ['any action on the object', { objectMetadataId: 'person-id' }, true],
    ['any action on any object', {}, true],
    [
      'another action',
      { objectMetadataId: 'person-id', action: 'updated' },
      false,
    ],
    [
      'another object',
      { objectMetadataId: 'company-id', action: 'created' },
      false,
    ],
    [
      'an object that no longer exists',
      { objectMetadataId: null, action: 'created' },
      false,
    ],
  ])(
    'should say whether a trigger on %s listens to a created person',
    (_description, settings, expected) => {
      expect(
        isTriggerListeningToRecordEvent({
          trigger: buildDatabaseEventTrigger(settings),
          recordEvent: PERSON_CREATED,
        }),
      ).toBe(expected);
    },
  );

  it('should only listen to upserts when the trigger names them', () => {
    const personUpserted = {
      objectMetadataId: 'person-id',
      action: 'upserted' as const,
    };

    expect(
      isTriggerListeningToRecordEvent({
        trigger: buildDatabaseEventTrigger({ objectMetadataId: 'person-id' }),
        recordEvent: personUpserted,
      }),
    ).toBe(false);
    expect(
      isTriggerListeningToRecordEvent({
        trigger: buildDatabaseEventTrigger(personUpserted),
        recordEvent: personUpserted,
      }),
    ).toBe(true);
  });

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
      expect(
        isTriggerListeningToRecordEvent({
          trigger,
          recordEvent: PERSON_CREATED,
        }),
      ).toBe(false);
    }
  });
});
