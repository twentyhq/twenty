import { type ObjectRecordUpdateEvent } from 'twenty-shared/database-events';

import { buildAgentTriggerPromptDetails } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/build-agent-trigger-prompt-details.util';

const EMPTY_FLAT_ENTITY_MAPS = {
  byUniversalIdentifier: {},
  universalIdentifierById: {},
  universalIdentifiersByApplicationId: {},
};

const TRIGGER = {
  agentId: 'agent-id',
  instructions: 'Qualify the company',
};

const COMPANY_EVENT: ObjectRecordUpdateEvent = {
  eventId: 'event-id',
  recordId: 'company-id',
  properties: {
    before: { name: 'New company', domainName: 'acme.com' },
    after: { name: 'Acme', domainName: 'acme.com' },
    diff: { name: { before: 'New company', after: 'Acme' } },
    updatedFields: ['name'],
  },
};

const buildDetails = (eventName: string) =>
  buildAgentTriggerPromptDetails({
    ...TRIGGER,
    payload: {
      type: 'DATABASE_EVENT',
      eventName,
      objectNameSingular: 'company',
      events: [COMPANY_EVENT],
    },
    flatObjectMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
    flatFieldMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
  });

describe('buildAgentTriggerPromptDetails', () => {
  it('keeps only the diff of an updated record', () => {
    expect(buildDetails('company.updated')).toEqual({
      ...TRIGGER,
      type: 'DATABASE_EVENT',
      eventName: 'company.updated',
      objectNameSingular: 'company',
      records: [
        {
          objectNameSingular: 'company',
          recordId: 'company-id',
          displayName: 'company-id',
          diff: { name: { before: 'New company', after: 'Acme' } },
        },
      ],
    });
  });

  it('keeps the values a deleted record had', () => {
    const details = buildDetails('company.deleted');

    expect(details.type === 'DATABASE_EVENT' && details.records[0]).toEqual(
      expect.objectContaining({
        before: { name: 'New company', domainName: 'acme.com' },
      }),
    );
  });

  it('describes a scheduled run with its trigger only', () => {
    expect(
      buildAgentTriggerPromptDetails({
        ...TRIGGER,
        payload: { type: 'CRON', firedAt: '2026-10-05T09:00:00.000Z' },
        flatObjectMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
        flatFieldMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
      }),
    ).toEqual({ ...TRIGGER, type: 'CRON' });
  });

  it('names the app event that started the run', () => {
    expect(
      buildAgentTriggerPromptDetails({
        ...TRIGGER,
        payload: {
          type: 'APP_EVENT',
          occurrence: {
            id: 'occurrence-id',
            type: 'messageAdded',
            occurredAt: '2026-11-30T10:00:00.000Z',
            properties: { text: 'Hello' },
          },
        },
        flatObjectMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
        flatFieldMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
      }),
    ).toEqual({ ...TRIGGER, type: 'APP_EVENT', eventName: 'messageAdded' });
  });
});
