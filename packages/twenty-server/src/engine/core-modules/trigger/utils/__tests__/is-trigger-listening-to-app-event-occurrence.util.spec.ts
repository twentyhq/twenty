import { isTriggerListeningToAppEventOccurrence } from 'src/engine/core-modules/trigger/utils/is-trigger-listening-to-app-event-occurrence.util';

const EMITTING_APPLICATION_ID = 'emitting-application-id';
const CONNECTED_ACCOUNT_ID = 'connected-account-id';

const isListening = ({
  applicationId = EMITTING_APPLICATION_ID,
  listenedConnectedAccountId,
  connectedAccountId,
  canListenToOtherApplications = true,
}: {
  applicationId?: string;
  listenedConnectedAccountId?: string;
  connectedAccountId?: string;
  canListenToOtherApplications?: boolean;
}) =>
  isTriggerListeningToAppEventOccurrence({
    trigger: {
      type: 'APP_EVENT',
      applicationId,
      settings: {
        eventUniversalIdentifier: 'event-universal-identifier',
        connectedAccountId: listenedConnectedAccountId,
      },
    },
    occurrence: {
      eventUniversalIdentifier: 'event-universal-identifier',
      emittingApplicationId: EMITTING_APPLICATION_ID,
      connectedAccountId,
    },
    canListenToOtherApplications,
  });

describe('isTriggerListeningToAppEventOccurrence', () => {
  it('should not listen to another event or with another type of trigger', () => {
    const occurrence = {
      eventUniversalIdentifier: 'event-universal-identifier',
      emittingApplicationId: EMITTING_APPLICATION_ID,
      connectedAccountId: undefined,
    };

    expect(
      isTriggerListeningToAppEventOccurrence({
        trigger: {
          type: 'APP_EVENT',
          applicationId: EMITTING_APPLICATION_ID,
          settings: { eventUniversalIdentifier: 'other-event' },
        },
        occurrence,
        canListenToOtherApplications: true,
      }),
    ).toBe(false);
    expect(
      isTriggerListeningToAppEventOccurrence({
        trigger: {
          type: 'CRON',
          applicationId: EMITTING_APPLICATION_ID,
          settings: { pattern: '* * * * *' },
        },
        occurrence,
        canListenToOtherApplications: true,
      }),
    ).toBe(false);
  });

  it('should only reach another application when the target listens to other applications', () => {
    expect(isListening({ applicationId: 'other-application-id' })).toBe(true);
    expect(
      isListening({
        applicationId: 'other-application-id',
        canListenToOtherApplications: false,
      }),
    ).toBe(false);
    expect(isListening({ canListenToOtherApplications: false })).toBe(true);
  });

  it('should reach every listening trigger when the occurrence has no connection', () => {
    expect(isListening({})).toBe(true);
    expect(
      isListening({ listenedConnectedAccountId: CONNECTED_ACCOUNT_ID }),
    ).toBe(true);
    expect(isListening({ applicationId: 'other-application-id' })).toBe(true);
  });

  it.each([
    ['the trigger naming the connection', {}, true],
    [
      'the trigger of another application naming the connection',
      { applicationId: 'other-application-id' },
      true,
    ],
    [
      'no trigger naming another connection',
      { listenedConnectedAccountId: 'other-connected-account-id' },
      false,
    ],
    [
      'the trigger of the emitter naming no connection',
      { listenedConnectedAccountId: undefined },
      true,
    ],
    [
      'no trigger of another application naming no connection',
      {
        applicationId: 'other-application-id',
        listenedConnectedAccountId: undefined,
      },
      false,
    ],
  ])(
    'should reach %s when the occurrence happened on a connection',
    (_caseName, overrides, expected) => {
      expect(
        isListening({
          listenedConnectedAccountId: CONNECTED_ACCOUNT_ID,
          connectedAccountId: CONNECTED_ACCOUNT_ID,
          ...overrides,
        }),
      ).toBe(expected);
    },
  );
});
