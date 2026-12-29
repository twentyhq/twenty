import { areTriggerSettingsComplete } from '@/triggers/utils/areTriggerSettingsComplete';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';

const buildRouteSettings = (path: string) => ({
  __typename: 'TriggerRouteSettings' as const,
  path,
  httpMethods: ['POST'],
  isAuthRequired: false,
  forwardedRequestHeaders: null,
});

describe('areTriggerSettingsComplete', () => {
  it('waits for a full cron pattern', () => {
    expect(
      areTriggerSettingsComplete(buildDefaultCronTriggerSettings('0 9 * * 1')),
    ).toBe(true);
    expect(
      areTriggerSettingsComplete(buildDefaultCronTriggerSettings('0 9 *')),
    ).toBe(false);
  });

  it('waits for a path', () => {
    expect(areTriggerSettingsComplete(buildRouteSettings('/orders'))).toBe(
      true,
    );
    expect(areTriggerSettingsComplete(buildRouteSettings(' '))).toBe(false);
  });
});
