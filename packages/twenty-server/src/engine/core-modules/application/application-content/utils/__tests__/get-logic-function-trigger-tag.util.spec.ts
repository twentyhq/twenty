import { getLogicFunctionTriggerTag } from 'src/engine/core-modules/application/application-content/utils/get-logic-function-trigger-tag.util';

const EVENT_UNIVERSAL_IDENTIFIER = '20000000-0000-4000-8000-000000000001';

describe('getLogicFunctionTriggerTag', () => {
  it('should tag an installed logic function triggered by an app event', () => {
    expect(
      getLogicFunctionTriggerTag({
        appEventTriggerSettings: {
          eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        },
        databaseEventTriggerSettings: null,
        workflowActionTriggerSettings: null,
      }),
    ).toBe('APP_EVENT');
  });

  it('should tag a manifest logic function triggered by an app event', () => {
    expect(
      getLogicFunctionTriggerTag({
        eventTriggerSettings: {
          on: 'appEvent',
          eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        },
      }),
    ).toBe('APP_EVENT');
  });

  it('should tag a manifest logic function triggered by a record event', () => {
    expect(
      getLogicFunctionTriggerTag({
        eventTriggerSettings: { on: 'recordEvent', action: '*' },
      }),
    ).toBe('DATABASE_EVENT');
  });

  it('should return null without any trigger', () => {
    expect(
      getLogicFunctionTriggerTag({
        appEventTriggerSettings: null,
        databaseEventTriggerSettings: null,
      }),
    ).toBeNull();
  });
});
