import { buildTriggerSamplePayload } from '@/triggers/utils/buildTriggerSamplePayload';

const EVENT_UNIVERSAL_IDENTIFIER = '5b0c8f3e-2a7d-4e1b-9c64-1f8a3d5e7b92';

const APP_EVENT = {
  universalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
  name: 'callFinished',
  schema: { properties: { duration: { type: 'number' as const } } },
};

const APP_EVENT_SETTINGS = {
  __typename: 'TriggerAppEventSettings' as const,
  eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
  connectedAccountId: null,
  condition: null,
};

describe('buildTriggerSamplePayload', () => {
  it('sends an empty input for a schedule', () => {
    expect(
      buildTriggerSamplePayload({
        settings: {
          __typename: 'TriggerCronSettings',
          pattern: '0 * * * *',
          spreadMs: null,
        },
        objectMetadataItems: [],
        appEvents: [],
      }),
    ).toEqual({});
  });

  it('names the watched object of a record event', () => {
    expect(
      buildTriggerSamplePayload({
        settings: {
          __typename: 'TriggerDatabaseEventSettings',
          objectMetadataId: 'person-id',
          action: 'created',
          watchedFieldMetadataIds: null,
          batchMode: null,
          condition: null,
        },
        objectMetadataItems: [
          { id: 'person-id', nameSingular: 'person', fields: [] },
        ],
        appEvents: [],
      }),
    ).toEqual(expect.objectContaining({ name: 'person.created' }));
  });

  it('builds the properties of the followed app event', () => {
    expect(
      buildTriggerSamplePayload({
        settings: APP_EVENT_SETTINGS,
        objectMetadataItems: [],
        appEvents: [APP_EVENT],
      }),
    ).toEqual(
      expect.objectContaining({
        type: 'callFinished',
        properties: { duration: expect.any(Number) },
      }),
    );
  });

  it('has no sample for an app event that is no longer installed', () => {
    expect(
      buildTriggerSamplePayload({
        settings: APP_EVENT_SETTINGS,
        objectMetadataItems: [],
        appEvents: [],
      }),
    ).toBeUndefined();
  });
});
