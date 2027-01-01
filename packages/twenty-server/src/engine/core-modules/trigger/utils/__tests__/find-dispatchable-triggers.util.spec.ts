import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { findDispatchableTriggers } from 'src/engine/core-modules/trigger/utils/find-dispatchable-triggers.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

const TARGET: AgentTriggerTarget = { type: 'AGENT', agentId: 'agent-id' };

const buildFlatTrigger = (overrides: Partial<FlatTrigger> = {}): FlatTrigger =>
  ({
    universalIdentifier: 'trigger-universal-identifier',
    applicationId: 'application-id',
    type: 'CRON',
    settings: { pattern: '0 9 * * 1', spreadMs: 600_000 },
    universalSettings: { pattern: '0 9 * * 1', spreadMs: 600_000 },
    isActive: true,
    agentId: 'agent-id',
    ...overrides,
  }) as FlatTrigger;

const findTriggers = (flatTrigger: FlatTrigger) =>
  findDispatchableTriggers({
    flatTriggerMaps: {
      byUniversalIdentifier: {
        [flatTrigger.universalIdentifier]: flatTrigger,
      },
    },
    findTarget: ({ agentId }) =>
      agentId === TARGET.agentId ? TARGET : undefined,
  });

describe('findDispatchableTriggers', () => {
  it.each<[string, Partial<FlatTrigger>]>([
    ['cron', {}],
    [
      'one-time',
      { type: 'ONCE', settings: { at: '2026-11-30T10:00:00.000Z' } },
    ],
    [
      'app event',
      {
        type: 'APP_EVENT',
        settings: { eventUniversalIdentifier: 'event-universal-identifier' },
      },
    ],
    [
      'record event',
      {
        type: 'DATABASE_EVENT',
        settings: {
          objectMetadataId: 'company-id',
          action: 'updated',
          watchedFieldMetadataIds: ['name-field-id'],
          batchMode: true,
        },
        universalSettings: {
          objectMetadataUniversalIdentifier: 'company',
          watchedFieldMetadataUniversalIdentifiers: ['company-name'],
        },
      },
    ],
    [
      'record event naming no object',
      { type: 'DATABASE_EVENT', settings: {}, universalSettings: {} },
    ],
  ])('should give a %s row its target', (_caseName, overrides) => {
    const flatTrigger = buildFlatTrigger(overrides);

    expect(findTriggers(flatTrigger)).toEqual([
      {
        universalIdentifier: flatTrigger.universalIdentifier,
        applicationId: flatTrigger.applicationId,
        type: flatTrigger.type,
        settings: flatTrigger.settings,
        target: TARGET,
      },
    ]);
  });

  it.each<[string, Partial<FlatTrigger>]>([
    ['is paused', { isActive: false }],
    ['has no target', { agentId: 'other-agent-id' }],
    ['is a route', { type: 'ROUTE' }],
    [
      'listens to an object that is gone',
      {
        type: 'DATABASE_EVENT',
        settings: { objectMetadataId: null },
        universalSettings: { objectMetadataUniversalIdentifier: null },
      },
    ],
    [
      'watches a field that is gone',
      {
        type: 'DATABASE_EVENT',
        universalSettings: {
          objectMetadataUniversalIdentifier: 'company',
          watchedFieldMetadataUniversalIdentifiers: ['company-name', null],
        },
      },
    ],
  ])('should leave out a row that %s', (_caseName, overrides) => {
    expect(findTriggers(buildFlatTrigger(overrides))).toEqual([]);
  });
});
