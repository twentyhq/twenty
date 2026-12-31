import { type ConversationTriggerTargetSettings } from 'twenty-shared/application';

import { validateFlatTriggerConversationTarget } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-conversation-target.util';

const NOW = new Date('2026-12-28T10:00:00.000Z');
const THREAD_ID = '20202020-0000-4000-8000-000000000001';
const DAY_IN_MS = 24 * 60 * 60 * 1000;

const TARGET_SETTINGS: ConversationTriggerTargetSettings = {
  instructions: 'Tell me if Acme replied',
  applicationId: null,
};

type FlatTrigger = Parameters<
  typeof validateFlatTriggerConversationTarget
>[0]['flatTrigger'];

const buildCronTrigger = (overrides: Partial<FlatTrigger> = {}) =>
  ({
    universalIdentifier: 'trigger',
    type: 'CRON',
    universalSettings: { pattern: '0 9 * * 1' },
    inboxThreadId: THREAD_ID,
    targetSettings: TARGET_SETTINGS,
    expiresAt: new Date(NOW.getTime() + 7 * DAY_IN_MS).toISOString(),
    isPrivate: true,
    createdByUserWorkspaceId: 'user-workspace',
    ...overrides,
  }) as FlatTrigger;

const validate = (
  flatTrigger: FlatTrigger,
  otherTriggers: Pick<
    FlatTrigger,
    'universalIdentifier' | 'inboxThreadId' | 'expiresAt'
  >[] = [],
) =>
  validateFlatTriggerConversationTarget({
    flatTrigger,
    flatTriggerMaps: {
      byUniversalIdentifier: Object.fromEntries(
        otherTriggers.map((trigger) => [trigger.universalIdentifier, trigger]),
      ),
    },
  }).map(({ message }) => message);

describe('validateFlatTriggerConversationTarget', () => {
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(NOW);
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('should accept a repeating trigger that expires', () => {
    expect(validate(buildCronTrigger())).toEqual([]);
  });

  it('should accept a trigger on record changes that expires', () => {
    expect(
      validate(
        buildCronTrigger({
          type: 'DATABASE_EVENT',
          universalSettings: {
            objectMetadataUniversalIdentifier: 'company',
            action: 'created',
          },
        }),
      ),
    ).toEqual([]);
  });

  it('should accept a trigger that fires once without an expiry', () => {
    expect(
      validate(
        buildCronTrigger({
          type: 'ONCE',
          universalSettings: { at: '2027-03-01T09:00:00.000Z' },
          expiresAt: null,
        }),
      ),
    ).toEqual([]);
  });

  it.each([
    ['is not private', { isPrivate: false }, 'must be private'],
    ['has no owner', { createdByUserWorkspaceId: null }, 'must be private'],
    ['never expires', { expiresAt: null }, 'must expire within 30 days'],
    [
      'expires too late',
      { expiresAt: new Date(NOW.getTime() + 31 * DAY_IN_MS).toISOString() },
      'must expire within 30 days',
    ],
    [
      'fires every half hour',
      { universalSettings: { pattern: '*/30 * * * *' } },
      'more than once an hour',
    ],
    [
      'fires twice within an hour each day',
      { universalSettings: { pattern: '0,30 9 * * *' } },
      'more than once an hour',
    ],
    [
      'answers a route',
      { type: 'ROUTE', universalSettings: {} },
      'must be of type CRON, ONCE, DATABASE_EVENT or APP_EVENT',
    ],
    [
      'listens to an application event forever',
      { type: 'APP_EVENT', universalSettings: {}, expiresAt: null },
      'must expire within 30 days',
    ],
    [
      'listens to record changes forever',
      { type: 'DATABASE_EVENT', universalSettings: {}, expiresAt: null },
      'must expire within 30 days',
    ],
    [
      'has no instructions',
      { targetSettings: { ...TARGET_SETTINGS, instructions: ' ' } },
      'needs instructions',
    ],
    [
      'does not say which application it was created through',
      { targetSettings: { instructions: 'Check' } },
      'must state the application',
    ],
  ] as const)('should refuse a trigger that %s', (_, overrides, message) => {
    expect(
      validate(buildCronTrigger(overrides as unknown as Partial<FlatTrigger>)),
    ).toEqual([expect.stringContaining(message)]);
  });

  it('should count only the other active triggers of the same conversation', () => {
    const buildOthers = (
      count: number,
      inboxThreadId: string,
      expiresAt: string | null = null,
    ) =>
      Array.from({ length: count }, (_, index) => ({
        universalIdentifier: `${inboxThreadId}-${expiresAt}-${index}`,
        inboxThreadId,
        expiresAt,
      }));

    expect(
      validate(buildCronTrigger(), [
        ...buildOthers(9, THREAD_ID),
        ...buildOthers(20, 'another-thread'),
        ...buildOthers(5, THREAD_ID, NOW.toISOString()),
        {
          universalIdentifier: 'trigger',
          inboxThreadId: THREAD_ID,
          expiresAt: null,
        },
      ]),
    ).toEqual([]);
    expect(validate(buildCronTrigger(), buildOthers(10, THREAD_ID))).toEqual([
      expect.stringContaining('cannot have more than 10 triggers'),
    ]);
  });
});
