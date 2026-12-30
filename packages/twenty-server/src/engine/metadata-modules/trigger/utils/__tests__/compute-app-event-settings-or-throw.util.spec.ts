import { type FollowableAppEvent } from 'src/engine/metadata-modules/trigger/types/followable-app-event.type';
import { computeAppEventSettingsOrThrow } from 'src/engine/metadata-modules/trigger/utils/compute-app-event-settings-or-throw.util';

const buildFollowableAppEvent = (
  universalIdentifier: string,
  connectedAccounts?: FollowableAppEvent['connectedAccounts'],
): FollowableAppEvent => ({
  flatEventMetadata: {
    universalIdentifier,
  } as FollowableAppEvent['flatEventMetadata'],
  applicationName: 'LinkedIn',
  connectedAccounts,
});

const compute = (
  appEvent: Parameters<typeof computeAppEventSettingsOrThrow>[0]['appEvent'],
  options: Partial<Parameters<typeof computeAppEventSettingsOrThrow>[0]> = {},
) =>
  computeAppEventSettingsOrThrow({
    appEvent,
    isConnectedAccountRequired: true,
    followableAppEvents: [
      buildFollowableAppEvent('app-wide-event'),
      buildFollowableAppEvent('account-event', [
        { id: 'usable-account', name: null, handle: 'jane' },
      ]),
      buildFollowableAppEvent('event-without-usable-account', []),
    ],
    ...options,
  });

describe('computeAppEventSettingsOrThrow', () => {
  it('should follow an event without an account', () => {
    expect(compute({ eventUniversalIdentifier: 'app-wide-event' })).toEqual({
      eventUniversalIdentifier: 'app-wide-event',
    });
  });

  it('should follow an account the member can use, under a condition', () => {
    expect(
      compute({
        eventUniversalIdentifier: 'account-event',
        connectedAccountId: 'usable-account',
        condition: "event.properties.text == 'Hello'",
      }),
    ).toEqual({
      eventUniversalIdentifier: 'account-event',
      connectedAccountId: 'usable-account',
      conditionTree: expect.objectContaining({ type: expect.any(String) }),
    });
  });

  it('should follow every account when none has to be named', () => {
    expect(
      compute(
        { eventUniversalIdentifier: 'account-event' },
        { isConnectedAccountRequired: false },
      ),
    ).toEqual({ eventUniversalIdentifier: 'account-event' });
  });

  it('should keep a stored account the caller cannot use, but not switch to it', () => {
    const appEvent = {
      eventUniversalIdentifier: 'account-event',
      connectedAccountId: 'account-of-someone-else',
    };

    expect(compute(appEvent, { storedSettings: appEvent })).toEqual(appEvent);
    expect(() =>
      compute(appEvent, {
        storedSettings: { eventUniversalIdentifier: 'account-event' },
        isConnectedAccountRequired: false,
      }),
    ).toThrow('needs the connectedAccountId');
  });

  it.each([
    ['an unknown event', { eventUniversalIdentifier: 'other' }, 'not found'],
    [
      'an account event without its account',
      { eventUniversalIdentifier: 'account-event' },
      'needs the connectedAccountId',
    ],
    [
      'an account the member cannot use',
      {
        eventUniversalIdentifier: 'account-event',
        connectedAccountId: 'account-of-someone-else',
      },
      'needs the connectedAccountId',
    ],
    [
      'an account event the member has no account for',
      {
        eventUniversalIdentifier: 'event-without-usable-account',
        connectedAccountId: 'usable-account',
      },
      'needs the connectedAccountId',
    ],
    [
      'an account on an event that has none',
      {
        eventUniversalIdentifier: 'app-wide-event',
        connectedAccountId: 'usable-account',
      },
      'does not happen on a connected account',
    ],
    [
      'an invalid condition',
      { eventUniversalIdentifier: 'app-wide-event', condition: 'stage ==' },
      'is invalid',
    ],
  ])('should refuse %s', (_, appEvent, message) => {
    expect(() => compute(appEvent)).toThrow(message);
  });
});
