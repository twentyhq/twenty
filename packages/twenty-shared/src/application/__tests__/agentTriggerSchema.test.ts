import {
  agentTriggerSchema,
  agentTriggersSchema,
} from '@/application/agentTriggerSchema';

const CRON_TRIGGER = {
  id: '6f1b5a3e-3c3f-4f4a-9a43-0a7f5d6c2b11',
  type: 'CRON' as const,
  isActive: true,
  instructions: null,
  settings: { pattern: '0 9 * * 1' },
};

const DATABASE_EVENT_TRIGGER = {
  id: '0d2b1a8c-77a4-4e2e-8f0c-3a8e9f6b4c22',
  type: 'DATABASE_EVENT' as const,
  isActive: true,
  instructions: 'Qualify the new company',
  settings: { eventName: 'company.created' },
};

const APP_EVENT_TRIGGER = {
  id: '4c7e2d1a-9b3f-4e6a-8c5d-1f2a3b4c5d6e',
  type: 'APP_EVENT' as const,
  isActive: true,
  instructions: null,
  settings: {
    eventUniversalIdentifier: '9b2c1d3e-4f5a-4b6c-8d7e-0f1a2b3c4d5e',
  },
};

describe('agentTriggerSchema', () => {
  it('accepts an app event trigger and rejects one whose event is not a UUID', () => {
    expect(agentTriggerSchema.safeParse(APP_EVENT_TRIGGER).success).toBe(true);
    expect(
      agentTriggerSchema.safeParse({
        ...APP_EVENT_TRIGGER,
        settings: { eventUniversalIdentifier: 'messageAdded' },
      }).success,
    ).toBe(false);
  });

  it('accepts valid cron and database event triggers', () => {
    expect(agentTriggerSchema.safeParse(CRON_TRIGGER).success).toBe(true);
    expect(agentTriggerSchema.safeParse(DATABASE_EVENT_TRIGGER).success).toBe(
      true,
    );
  });

  it('rejects a cron pattern that is still being typed', () => {
    expect(
      agentTriggerSchema.safeParse({
        ...CRON_TRIGGER,
        settings: { pattern: '0 9 *' },
      }).success,
    ).toBe(false);
  });

  it('rejects a cleared cron pattern', () => {
    expect(
      agentTriggerSchema.safeParse({
        ...CRON_TRIGGER,
        settings: { pattern: '  ' },
      }).success,
    ).toBe(false);
  });

  it('rejects an event name without an action', () => {
    expect(
      agentTriggerSchema.safeParse({
        ...DATABASE_EVENT_TRIGGER,
        settings: { eventName: 'company' },
      }).success,
    ).toBe(false);
  });

  it('rejects instructions longer than the server accepts', () => {
    expect(
      agentTriggerSchema.safeParse({
        ...CRON_TRIGGER,
        instructions: 'a'.repeat(10_001),
      }).success,
    ).toBe(false);
  });

  it('rejects watched fields outside of an updated event or with empty names', () => {
    expect(
      agentTriggerSchema.safeParse({
        ...DATABASE_EVENT_TRIGGER,
        settings: { eventName: 'company.created', updatedFields: ['name'] },
      }).success,
    ).toBe(false);
    expect(
      agentTriggerSchema.safeParse({
        ...DATABASE_EVENT_TRIGGER,
        settings: { eventName: 'company.updated', updatedFields: [''] },
      }).success,
    ).toBe(false);
    expect(
      agentTriggerSchema.safeParse({
        ...DATABASE_EVENT_TRIGGER,
        settings: { eventName: 'company.updated', updatedFields: ['name'] },
      }).success,
    ).toBe(true);
  });

  it('rejects the nil UUID as a trigger id', () => {
    expect(
      agentTriggerSchema.safeParse({
        ...CRON_TRIGGER,
        id: '00000000-0000-0000-0000-000000000000',
      }).success,
    ).toBe(false);
  });

  it('rejects null for an optional key', () => {
    expect(
      agentTriggerSchema.safeParse({ ...CRON_TRIGGER, conversation: null })
        .success,
    ).toBe(false);
  });
});

describe('agentTriggersSchema', () => {
  it('accepts a list of triggers with distinct ids', () => {
    expect(
      agentTriggersSchema.safeParse([CRON_TRIGGER, DATABASE_EVENT_TRIGGER])
        .success,
    ).toBe(true);
  });

  it('rejects two triggers sharing an id', () => {
    expect(
      agentTriggersSchema.safeParse([CRON_TRIGGER, CRON_TRIGGER]).success,
    ).toBe(false);
  });

  it('rejects more triggers than an agent can have', () => {
    const triggers = Array.from({ length: 21 }, (_, index) => ({
      ...CRON_TRIGGER,
      id: `0d2b1a8c-77a4-4e2e-8f0c-${String(index).padStart(12, '0')}`,
    }));

    expect(agentTriggersSchema.safeParse(triggers).success).toBe(false);
  });
});
