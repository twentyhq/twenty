import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { areTriggerSettingsComplete } from '@/triggers/utils/areTriggerSettingsComplete';
import { buildDefaultAppEventTriggerSettings } from '@/triggers/utils/buildDefaultAppEventTriggerSettings';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { buildDefaultRecordEventTriggerSettings } from '@/triggers/utils/buildDefaultRecordEventTriggerSettings';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const buildRouteSettings = (path: string) => ({
  __typename: 'TriggerRouteSettings' as const,
  path,
  httpMethods: ['POST'],
  isAuthRequired: false,
  forwardedRequestHeaders: null,
});

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const personId = objectMetadataItems.find(
  ({ nameSingular }) => nameSingular === 'person',
)!.id;

const buildRecordSettings = (condition: string | null) => ({
  ...buildDefaultRecordEventTriggerSettings({
    objectMetadataId: personId,
    action: 'updated',
  }),
  condition,
});

const isComplete = (
  settings: TriggerSettings,
  savedSettings: TriggerSettings = settings,
) =>
  areTriggerSettingsComplete({ settings, savedSettings, objectMetadataItems });

describe('areTriggerSettingsComplete', () => {
  it('waits for a full cron pattern', () => {
    expect(isComplete(buildDefaultCronTriggerSettings('0 9 * * 1'))).toBe(true);
    expect(isComplete(buildDefaultCronTriggerSettings('0 9 *'))).toBe(false);
  });

  it('waits for a path', () => {
    expect(isComplete(buildRouteSettings('/orders'))).toBe(true);
    expect(isComplete(buildRouteSettings(' '))).toBe(false);
  });

  it.each([
    [null, true],
    ['jobTitle == "CEO"', true],
    ['event.workspaceMemberId != "member-1"', true],
    ['jobTitle >', false],
    ['jobTitle = "CEO"', false],
    ['deletedField == "CEO"', false],
  ])('reports whether the condition %s can be saved', (condition, expected) => {
    expect(
      isComplete(buildRecordSettings(condition), buildRecordSettings(null)),
    ).toBe(expected);
  });

  it('lets other settings change while a saved condition reads a deleted field', () => {
    const savedSettings = buildRecordSettings('deletedField == "CEO"');

    expect(
      isComplete({ ...savedSettings, action: 'created' }, savedSettings),
    ).toBe(true);
  });

  it.each([
    [null, true],
    ['event.properties.amount > 100', true],
    ['event.properties.amount >', false],
    ['jobTitle == "CEO"', false],
  ])(
    'reports whether the app event condition %s can be saved',
    (condition, expected) => {
      const savedSettings = buildDefaultAppEventTriggerSettings('event-1');

      expect(isComplete({ ...savedSettings, condition }, savedSettings)).toBe(
        expected,
      );
    },
  );
});
