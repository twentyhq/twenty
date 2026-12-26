import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallWebhookHandler } from 'src/logic-functions/aircall-webhook';
import { fakeCoreApi } from 'src/logic-functions/services/__tests__/fake-core-api-client';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

const { stageOptions } = vi.hoisted(() => ({
  stageOptions: [
    { value: 'PROPOSAL', label: 'Quote sent' },
    { value: 'CUSTOMER', label: 'Customer' },
  ],
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

vi.mock('twenty-client-sdk/core', async () => {
  const { fakeCoreApi: fakeApi } =
    await import('src/logic-functions/services/__tests__/fake-core-api-client');

  return fakeApi.module;
});

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class {
    query = async () => ({
      currentWorkspace: {
        workspaceUrls: {
          customUrl: null,
          subdomainUrl: 'https://acme.twenty.com/',
        },
      },
      objects: {
        edges: [
          {
            node: {
              fieldsList: [
                {
                  name: 'stage',
                  options: stageOptions,
                },
              ],
            },
          },
        ],
      },
    });
  },
}));

const CALL_ENDED = {
  event: 'call.ended',
  data: {
    id: 812,
    direction: 'inbound',
    started_at: 1584998199,
    answered_at: 1584998205,
    ended_at: 1584998210,
    voicemail: null,
    raw_digits: '+1 800-123-4567',
    number: { name: 'French Office', digits: '+33 1 76 11 11 11' },
    user: { name: 'John Doe', email: 'John.Doe@acme.com' },
    contact: null,
  },
};
const TOKEN = '45XXYYZZa08';
const CALL_CREATED = {
  event: 'call.created',
  token: TOKEN,
  data: { ...CALL_ENDED.data, answered_at: null, ended_at: null },
};
const GARY = {
  id: 'person-1',
  name: { firstName: 'Gary', lastName: 'Jennings' },
  companyId: 'company-1',
  phones: { primaryPhoneNumber: '8001234567', primaryPhoneCallingCode: '+1' },
};
const REGISTRATION_KEY = 'aircall-webhook:connection-1:setup-1';
const CLAIM_KEY = 'aircall-connection:connection-1:setup-1';

const deliver = ({
  connectionId = 'connection-1',
  body,
}: {
  connectionId?: string;
  body: object | null;
}) =>
  aircallWebhookHandler({
    queryStringParameters: { connectionId, setupId: 'setup-1' },
    body,
  });

describe('aircallWebhookHandler', () => {
  beforeEach(() => {
    fakeCoreApi.reset();
    fakeLogicFunctionSdk.reset();
    vi.stubEnv('APPLICATION_ID', 'aircall-application');
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: 'webhook-1',
      token: TOKEN,
    });
    fakeLogicFunctionSdk.claims.add(CLAIM_KEY);
    fakeLogicFunctionSdk.accessTokens.set('connection-1', 'id:token');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('should save a finished call once when Aircall sends it twice', async () => {
    const body = { ...CALL_ENDED, token: TOKEN };

    await expect(deliver({ body })).resolves.toEqual({
      success: true,
      callId: '812',
      outcome: 'SAVED',
    });
    await deliver({ body });

    expect([...fakeCoreApi.calls.values()]).toEqual([
      {
        id: expect.any(String),
        applicationId: 'aircall-application',
        title: 'Call with +1 800-123-4567',
        direction: 'INBOUND',
        status: 'ANSWERED',
        startedAt: '2020-03-23T21:16:39.000Z',
        answeredAt: '2020-03-23T21:16:45.000Z',
        endedAt: '2020-03-23T21:16:50.000Z',
        externalId: '812',
      },
    ]);
  });

  it('should add both sides of the call and link the teammate', async () => {
    fakeCoreApi.workspaceMembers.push({
      id: 'member-1',
      userEmail: 'john.doe@acme.com',
    });

    await deliver({ body: { ...CALL_ENDED, token: TOKEN } });

    const [call] = fakeCoreApi.calls.values();

    expect([...fakeCoreApi.callParticipants.values()]).toEqual([
      {
        id: expect.any(String),
        callId: call.id,
        role: 'FROM',
        handle: '+18001234567',
        displayName: null,
        personId: null,
        workspaceMemberId: null,
      },
      {
        id: expect.any(String),
        callId: call.id,
        role: 'TO',
        handle: '+33176111111',
        displayName: 'John Doe',
        personId: null,
        workspaceMemberId: 'member-1',
      },
    ]);
  });

  it.each([
    {
      name: 'main',
      phones: {
        primaryPhoneNumber: '8001234567',
        primaryPhoneCallingCode: '+1',
      },
    },
    {
      name: 'additional',
      phones: {
        primaryPhoneNumber: '611223344',
        primaryPhoneCallingCode: '+33',
        additionalPhones: [{ number: '8001234567', callingCode: '+1' }],
      },
    },
  ])(
    'should link the person who has the number as $name phone',
    async ({ phones }) => {
      fakeCoreApi.people.push(
        {
          id: 'person-other-country',
          phones: {
            primaryPhoneNumber: '8001234567',
            primaryPhoneCallingCode: '+44',
          },
        },
        {
          id: 'person-1',
          name: { firstName: 'Gary', lastName: 'Jennings' },
          phones,
        },
      );

      await deliver({ body: { ...CALL_ENDED, token: TOKEN } });

      expect([...fakeCoreApi.calls.values()]).toMatchObject([
        { title: 'Call with Gary Jennings' },
      ]);
      expect([...fakeCoreApi.callParticipants.values()]).toMatchObject([
        { role: 'FROM', personId: 'person-1' },
        { role: 'TO', personId: null },
      ]);
    },
  );

  it('should add the call to the person, their company and their opportunities once', async () => {
    fakeCoreApi.people.push({
      id: 'person-1',
      companyId: 'company-1',
      phones: {
        primaryPhoneNumber: '8001234567',
        primaryPhoneCallingCode: '+1',
      },
    });
    fakeCoreApi.opportunities.push(
      { id: 'opportunity-1', pointOfContactId: 'person-1' },
      { id: 'opportunity-2', pointOfContactId: 'person-2' },
    );
    const body = { ...CALL_ENDED, token: TOKEN };

    await deliver({ body });

    const [companyTarget] = [...fakeCoreApi.callTargets.values()].slice(1);

    companyTarget.deletedAt = '2026-12-24T10:00:00.000Z';
    await deliver({ body });

    expect([...fakeCoreApi.callTargets.values()]).toEqual([
      expect.objectContaining({ targetPersonId: 'person-1' }),
      expect.objectContaining({
        targetCompanyId: 'company-1',
        deletedAt: '2026-12-24T10:00:00.000Z',
      }),
      expect.objectContaining({ targetOpportunityId: 'opportunity-1' }),
    ]);
  });

  it.each([
    { policy: undefined, direction: 'outbound', personCount: 1 },
    { policy: undefined, direction: 'inbound', personCount: 0 },
    { policy: 'OUTBOUND_AND_INBOUND', direction: 'inbound', personCount: 1 },
    { policy: 'NONE', direction: 'outbound', personCount: 0 },
  ])(
    'should create $personCount people for an $direction call when the setting is $policy',
    async ({ policy, direction, personCount }) => {
      vi.stubEnv('AIRCALL_CONTACT_CREATION_POLICY', policy);

      await deliver({
        body: {
          ...CALL_ENDED,
          token: TOKEN,
          data: { ...CALL_ENDED.data, direction },
        },
      });

      expect(fakeCoreApi.people).toHaveLength(personCount);
      expect(fakeCoreApi.calls.size).toBe(1);
      expect(fakeCoreApi.callTargets.size).toBe(personCount);
    },
  );

  it('should link the call to the person it creates, once', async () => {
    const body = {
      ...CALL_ENDED,
      token: TOKEN,
      data: {
        ...CALL_ENDED.data,
        direction: 'outbound',
        contact: { first_name: 'Mary Ann', last_name: 'Smith' },
      },
    };

    const deliveries = await Promise.allSettled([
      deliver({ body }),
      deliver({ body }),
    ]);

    expect(deliveries).toContainEqual({
      status: 'fulfilled',
      value: { success: true, callId: '812', outcome: 'SAVED' },
    });
    await deliver({ body });

    expect(fakeCoreApi.people).toEqual([
      {
        id: expect.any(String),
        name: { firstName: 'Mary Ann', lastName: 'Smith' },
        phones: {
          primaryPhoneNumber: '18001234567',
          primaryPhoneCallingCode: '',
        },
      },
    ]);

    const [person] = fakeCoreApi.people;

    expect([...fakeCoreApi.calls.values()]).toMatchObject([
      { title: 'Call with Mary Ann Smith' },
    ]);
    expect([...fakeCoreApi.callParticipants.values()]).toMatchObject([
      { role: 'TO', personId: person.id },
      { role: 'FROM', personId: null },
    ]);
    expect([...fakeCoreApi.callTargets.values()]).toMatchObject([
      { targetPersonId: person.id },
    ]);
  });

  it.each([
    { name: 'was deleted', change: { deletedAt: '2026-12-24T10:00:00.000Z' } },
    {
      name: 'no longer has the number',
      change: {
        phones: { primaryPhoneNumber: '', primaryPhoneCallingCode: '' },
      },
    },
  ])(
    'should not create or link a person again who $name',
    async ({ change }) => {
      const body = {
        ...CALL_ENDED,
        token: TOKEN,
        data: { ...CALL_ENDED.data, direction: 'outbound' },
      };

      await deliver({ body });
      Object.assign(fakeCoreApi.people[0], change);
      await deliver({
        body: { ...body, data: { ...body.data, id: 813 } },
      });

      expect(fakeCoreApi.people).toHaveLength(1);
      expect(fakeCoreApi.calls.size).toBe(2);
      expect(fakeCoreApi.callTargets.size).toBe(1);
    },
  );

  it('should save the call without a person when Twenty refuses the number', async () => {
    fakeCoreApi.personCreationFailures.push(new Error('Invalid phone number'));

    await expect(
      deliver({
        body: {
          ...CALL_ENDED,
          token: TOKEN,
          data: { ...CALL_ENDED.data, direction: 'outbound' },
        },
      }),
    ).resolves.toMatchObject({ outcome: 'SAVED' });
    expect(fakeCoreApi.people).toEqual([]);
    expect(fakeCoreApi.callParticipants.size).toBe(2);
  });

  it('should not create a person for a hidden number', async () => {
    vi.stubEnv('AIRCALL_CONTACT_CREATION_POLICY', 'OUTBOUND_AND_INBOUND');

    await deliver({
      body: {
        ...CALL_ENDED,
        token: TOKEN,
        data: { ...CALL_ENDED.data, raw_digits: 'anonymous' },
      },
    });

    expect(fakeCoreApi.people).toEqual([]);
  });

  it('should not add the call to any record when nobody has the number', async () => {
    await deliver({ body: { ...CALL_ENDED, token: TOKEN } });

    expect(fakeCoreApi.callParticipants.size).toBe(2);
    expect(fakeCoreApi.callTargets.size).toBe(0);
  });

  it('should keep a participant that was deleted in Twenty deleted', async () => {
    const body = { ...CALL_ENDED, token: TOKEN };

    await deliver({ body });

    const [participant] = fakeCoreApi.callParticipants.values();

    participant.deletedAt = '2026-12-24T10:00:00.000Z';
    await deliver({ body });

    expect(fakeCoreApi.callParticipants.size).toBe(2);
    expect(fakeCoreApi.callParticipants.get(participant.id)).toHaveProperty(
      'deletedAt',
      '2026-12-24T10:00:00.000Z',
    );
  });

  it('should not bring back a call that was deleted in Twenty', async () => {
    const body = { ...CALL_ENDED, token: TOKEN };

    await deliver({ body });
    fakeCoreApi.calls.forEach((call) => {
      call.deletedAt = '2026-12-24T10:00:00.000Z';
    });

    await expect(deliver({ body })).resolves.toMatchObject({
      outcome: 'SKIPPED_DELETED',
    });
    expect([...fakeCoreApi.calls.values()]).toEqual([
      expect.objectContaining({ deletedAt: '2026-12-24T10:00:00.000Z' }),
    ]);
  });

  it('should ask Twenty to retry when the call cannot be saved', async () => {
    fakeCoreApi.failures.push(new Error('Too Many Requests'));

    await expect(
      deliver({ body: { ...CALL_ENDED, token: TOKEN } }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it.each(['recording', 'voicemail'])(
    'should add a recording to the call once Aircall has its %s',
    async (audioField) => {
      await deliver({ body: { ...CALL_ENDED, token: TOKEN } });

      expect(fakeCoreApi.callRecordings.size).toBe(0);
      expect(fakeLogicFunctionSdk.jobs).toEqual([]);

      const body = {
        event: 'call.comm_assets_generated',
        token: TOKEN,
        data: {
          ...CALL_ENDED.data,
          [audioField]: 'https://assets.aircall.io/812.mp3',
        },
      };

      await deliver({ body });

      expect(fakeLogicFunctionSdk.jobs).toEqual([
        {
          jobId: 'aircall-recording-812',
          payload: { connectedAccountId: 'connection-1', aircallCallId: '812' },
        },
      ]);

      await deliver({ body });

      const [call] = fakeCoreApi.calls.values();

      expect(fakeCoreApi.calls.size).toBe(1);
      expect([...fakeCoreApi.callRecordings.values()]).toEqual([
        {
          id: expect.any(String),
          callId: call.id,
          applicationId: 'aircall-application',
          externalRecordingId: '812',
          status: 'COMPLETED',
          title: 'Call with +1 800-123-4567',
          startedAt: '2020-03-23T21:16:39.000Z',
          endedAt: '2020-03-23T21:16:50.000Z',
        },
      ]);
    },
  );

  it('should queue a card with the person, their company and their open deal when a call starts', async () => {
    fakeCoreApi.people.push(GARY);
    fakeCoreApi.companies.push({ id: 'company-1', name: 'Acme' });
    fakeCoreApi.opportunities.push(
      {
        id: 'opportunity-older',
        pointOfContactId: 'person-1',
        name: 'Older deal',
        stage: 'PROPOSAL',
        updatedAt: '2026-01-01',
      },
      {
        id: 'opportunity-open',
        pointOfContactId: 'person-1',
        name: 'Renewal',
        stage: 'PROPOSAL',
        updatedAt: '2026-01-02',
      },
      ...Array.from({ length: 20 }, (_, index) => ({
        id: `opportunity-won-${index}`,
        pointOfContactId: 'person-1',
        name: 'Won deal',
        stage: 'CUSTOMER',
        updatedAt: '2026-01-03',
      })),
    );

    await expect(deliver({ body: CALL_CREATED })).resolves.toEqual({
      success: true,
      callId: '812',
      outcome: 'CARD_QUEUED',
    });

    const personLink = 'https://acme.twenty.com/object/person/person-1';

    expect(fakeLogicFunctionSdk.jobs).toEqual([
      {
        jobId: 'aircall-caller-card-812',
        payload: {
          connectedAccountId: 'connection-1',
          aircallCallId: '812',
          lines: [
            { type: 'title', text: 'Contact info', link: personLink },
            {
              type: 'shortText',
              label: 'Name',
              text: 'Gary Jennings',
              link: personLink,
            },
            {
              type: 'shortText',
              label: 'Company',
              text: 'Acme',
              link: 'https://acme.twenty.com/object/company/company-1',
            },
            {
              type: 'shortText',
              label: 'Deal',
              text: 'Renewal',
              link: 'https://acme.twenty.com/object/opportunity/opportunity-open',
            },
            { type: 'shortText', label: 'Stage', text: 'Quote sent' },
          ],
        },
      },
    ]);
    expect(fakeCoreApi.calls.size).toBe(0);
  });

  it('should not filter on the Customer stage when the workspace removed it', async () => {
    const [customerOption] = stageOptions.splice(1, 1);

    fakeCoreApi.people.push(GARY);
    fakeCoreApi.opportunities.push({
      id: 'opportunity-1',
      pointOfContactId: 'person-1',
      name: 'Renewal',
      stage: 'CUSTOMER',
    });

    await deliver({ body: CALL_CREATED });
    stageOptions.push(customerOption);

    expect(fakeLogicFunctionSdk.jobs).toMatchObject([
      {
        payload: {
          lines: expect.arrayContaining([
            expect.objectContaining({ label: 'Deal', text: 'Renewal' }),
          ]),
        },
      },
    ]);
  });

  it('should queue one card when Aircall delivers the start of a call again', async () => {
    await Promise.all([
      deliver({ body: CALL_CREATED }),
      deliver({ body: CALL_CREATED }),
    ]);
    await deliver({ body: CALL_CREATED });

    expect(fakeLogicFunctionSdk.jobs).toHaveLength(1);
  });

  it('should say on the card that nobody has the number', async () => {
    await deliver({ body: CALL_CREATED });

    expect(fakeLogicFunctionSdk.jobs).toMatchObject([
      {
        payload: {
          lines: [
            { type: 'title', text: 'Contact info' },
            { type: 'shortText', label: 'Number', text: '+1 800-123-4567' },
            { type: 'shortText', label: 'Name', text: 'Not found in Twenty' },
          ],
        },
      },
    ]);
  });

  it('should queue no card for a hidden number', async () => {
    await expect(
      deliver({
        body: {
          ...CALL_CREATED,
          data: { ...CALL_CREATED.data, raw_digits: 'anonymous' },
        },
      }),
    ).resolves.toMatchObject({ outcome: 'SKIPPED_HIDDEN_NUMBER' });
    expect(fakeLogicFunctionSdk.jobs).toEqual([]);
  });

  it('should ask Twenty to retry the card when the person cannot be read', async () => {
    fakeCoreApi.failures.push(new Error('Too Many Requests'));

    await expect(deliver({ body: CALL_CREATED })).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(fakeLogicFunctionSdk.jobs).toEqual([]);
  });

  it('should skip other events', async () => {
    await expect(
      deliver({ body: { event: 'call.tagged', token: TOKEN } }),
    ).resolves.toEqual({ success: true, skipped: true, event: 'call.tagged' });
    expect(fakeCoreApi.calls.size).toBe(0);
  });

  it.each([
    {
      name: 'another token',
      delivery: { body: { ...CALL_ENDED, token: 'forged' } },
    },
    {
      name: 'an unreadable call',
      delivery: { body: { event: 'call.ended', token: TOKEN, data: {} } },
    },
    { name: 'no token', delivery: { body: CALL_ENDED } },
    { name: 'no body', delivery: { body: null } },
    {
      name: 'a connection without a webhook',
      delivery: {
        connectionId: 'connection-2',
        body: { ...CALL_ENDED, token: TOKEN },
      },
    },
  ])('should refuse an event with $name', async ({ delivery }) => {
    await expect(deliver(delivery)).resolves.toMatchObject({ success: false });
    expect(fakeLogicFunctionSdk.claims).toContain(CLAIM_KEY);
    expect(fakeCoreApi.calls.size).toBe(0);
  });

  it('should refuse an event of a disconnected connection and stop routing the next ones', async () => {
    fakeLogicFunctionSdk.accessTokens.clear();

    await expect(
      deliver({ body: { ...CALL_ENDED, token: TOKEN } }),
    ).resolves.toEqual({
      success: false,
      error: 'Aircall connection was disconnected',
    });
    expect(fakeLogicFunctionSdk.claims.size).toBe(0);
    expect(fakeLogicFunctionSdk.values.has(REGISTRATION_KEY)).toBe(false);
  });
});
