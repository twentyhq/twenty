import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { queryMock, mutationMock, enqueueJobsMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  mutationMock: vi.fn(),
  enqueueJobsMock: vi.fn(),
}));
vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));
vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return { query: queryMock, mutation: mutationMock };
  }),
}));

import { pickSelectedFields } from 'src/__tests__/pick-selected-fields';

import applyInteractions from '../apply-interactions';
import onEmailInteraction from '../on-email-interaction';

const PERSON_ID = '11111111-1111-1111-1111-111111111111';
const MESSAGE_ID = '22222222-2222-2222-2222-222222222222';
const OLDER_MESSAGE_ID = '44444444-4444-4444-4444-444444444444';
const MEMBER_ID = '33333333-3333-3333-3333-333333333333';
const RECEIVED_AT = '2026-06-10T09:00:00.000Z';
const OLDER_RECEIVED_AT = '2026-06-01T09:00:00.000Z';

const enqueueHandler = onEmailInteraction.config.handler as (
  batch: unknown,
) => Promise<void>;
const applyHandler = applyInteractions.config.handler as (
  payload: unknown,
) => Promise<void>;

const handler = async (batch: unknown): Promise<void> => {
  await enqueueHandler(batch);

  for (const [{ jobs }] of [...enqueueJobsMock.mock.calls]) {
    await applyHandler(jobs[0].payload);
  }
};

const buildPage = (nodes: Record<string, unknown>[]) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage: false, endCursor: null },
});

const buildBatch = (
  participants: { personId: string | null; messageId: string | null }[],
) => ({
  name: 'messageParticipant.updated',
  events: participants.map(({ personId, messageId }, index) => ({
    recordId: `participant-${index}`,
    properties: {
      updatedFields: ['personId'],
      after: { id: `participant-${index}`, personId, messageId },
    },
  })),
});

const setupQueryMock = (
  messageParticipants: Record<string, unknown>[],
  messages: Record<string, unknown>[] = [],
) => {
  queryMock.mockImplementation((query) => {
    if (query.messageParticipants) {
      return Promise.resolve({
        messageParticipants: buildPage(
          messageParticipants.map((node) =>
            pickSelectedFields({
              record: node,
              selection: query.messageParticipants.edges.node,
            }),
          ),
        ),
      });
    }

    if (query.messages) {
      return Promise.resolve({
        messages: buildPage(
          messages.map((node) =>
            pickSelectedFields({
              record: node,
              selection: query.messages.edges.node,
            }),
          ),
        ),
      });
    }

    if (query.people) {
      const requestedIds: string[] = query.people.__args.filter.id.in;
      return Promise.resolve({
        people: buildPage(
          query.people.edges.node.companyId
            ? requestedIds.map((id) => ({ id, companyId: null }))
            : requestedIds.map((id) => ({ id })),
        ),
      });
    }

    if (query.companies) {
      return Promise.resolve({ companies: buildPage([]) });
    }

    return Promise.resolve({ opportunities: buildPage([]) });
  });
};

beforeEach(() => {
  queryMock.mockReset();
  mutationMock.mockReset();
  mutationMock.mockResolvedValue({});
  enqueueJobsMock.mockReset();
  enqueueJobsMock.mockResolvedValue({ enqueued: true });
});

describe('on-email-interaction definition', () => {
  it('should be valid and batch personId updates', () => {
    expect(onEmailInteraction.success).toBe(true);
    expect(onEmailInteraction.config.eventTriggerSettings).toEqual({
      on: 'recordEvent',
      objectUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageParticipant
          .universalIdentifier,
      action: 'updated',
      watchedFieldUniversalIdentifiers: [
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageParticipant.fields.person
          .universalIdentifier,
      ],
      batchMode: true,
    });
  });
});

describe('on-email-interaction handler', () => {
  it('sets interaction, owner, item, contacted and lastEmail for an outbound email', async () => {
    setupQueryMock([
      {
        messageId: MESSAGE_ID,
        role: 'TO',
        workspaceMemberId: null,
        message: { receivedAt: RECEIVED_AT },
      },
      {
        messageId: MESSAGE_ID,
        role: 'FROM',
        workspaceMemberId: MEMBER_ID,
        message: { receivedAt: RECEIVED_AT },
      },
    ]);

    await handler(buildBatch([{ personId: PERSON_ID, messageId: MESSAGE_ID }]));

    expect(mutationMock.mock.calls[0][0].createPeople.__args).toEqual({
      upsert: true,
      data: [
        {
          id: PERSON_ID,
          lastContactAt: RECEIVED_AT,
          lastContactById: MEMBER_ID,
          lastContactItemMessageId: MESSAGE_ID,
          lastContactItemCalendarEventId: null,
          lastOutboundAt: RECEIVED_AT,
          lastEmailId: MESSAGE_ID,
        },
      ],
    });
  });

  it('resolves every message of the batch in one query and updates each person once', async () => {
    setupQueryMock([
      {
        messageId: OLDER_MESSAGE_ID,
        role: 'FROM',
        workspaceMemberId: null,
        message: { receivedAt: OLDER_RECEIVED_AT },
      },
      {
        messageId: MESSAGE_ID,
        role: 'FROM',
        workspaceMemberId: MEMBER_ID,
        message: { receivedAt: RECEIVED_AT },
      },
    ]);

    await handler(
      buildBatch([
        { personId: PERSON_ID, messageId: OLDER_MESSAGE_ID },
        { personId: PERSON_ID, messageId: MESSAGE_ID },
      ]),
    );

    const participantQueries = queryMock.mock.calls.filter(
      ([query]) => query.messageParticipants,
    );
    expect(participantQueries).toHaveLength(1);
    expect(participantQueries[0][0].messageParticipants.__args.filter).toEqual({
      and: [
        { messageId: { in: [OLDER_MESSAGE_ID, MESSAGE_ID] } },
        {
          or: [
            { role: { eq: 'FROM' } },
            { workspaceMemberId: { is: 'NOT_NULL' } },
          ],
        },
      ],
    });
    expect(queryMock.mock.calls.some(([query]) => query.messages)).toBe(false);

    const personUpserts = mutationMock.mock.calls.filter(
      ([mutation]) => mutation.createPeople,
    );
    expect(personUpserts).toHaveLength(1);
    expect(personUpserts[0][0].createPeople.__args.data).toEqual([
      {
        id: PERSON_ID,
        lastContactAt: RECEIVED_AT,
        lastContactById: MEMBER_ID,
        lastContactItemMessageId: MESSAGE_ID,
        lastContactItemCalendarEventId: null,
        lastOutboundAt: RECEIVED_AT,
        lastInboundAt: OLDER_RECEIVED_AT,
        lastEmailId: MESSAGE_ID,
      },
    ]);
  });

  it('should do nothing when no participant has both a person and a message', async () => {
    await handler(
      buildBatch([
        { personId: null, messageId: MESSAGE_ID },
        { personId: PERSON_ID, messageId: null },
      ]),
    );

    expect(queryMock).not.toHaveBeenCalled();
    expect(mutationMock).not.toHaveBeenCalled();
  });

  it('should not update the person when the message has no receivedAt', async () => {
    setupQueryMock([
      {
        messageId: MESSAGE_ID,
        role: 'FROM',
        workspaceMemberId: MEMBER_ID,
        message: { receivedAt: null },
      },
    ]);

    await handler(buildBatch([{ personId: PERSON_ID, messageId: MESSAGE_ID }]));

    expect(mutationMock).not.toHaveBeenCalled();
  });

  it('ignores a draft email', async () => {
    setupQueryMock([
      {
        messageId: MESSAGE_ID,
        role: 'FROM',
        workspaceMemberId: MEMBER_ID,
        message: { receivedAt: RECEIVED_AT, isDraft: true },
      },
    ]);

    await handler(buildBatch([{ personId: PERSON_ID, messageId: MESSAGE_ID }]));

    expect(mutationMock).not.toHaveBeenCalled();
  });

  it('ignores a draft email without a sender or team member participant', async () => {
    setupQueryMock(
      [],
      [{ id: MESSAGE_ID, receivedAt: RECEIVED_AT, isDraft: true }],
    );

    await handler(buildBatch([{ personId: PERSON_ID, messageId: MESSAGE_ID }]));

    expect(mutationMock).not.toHaveBeenCalled();
  });

  it('counts a message without a sender or team member participant as an inbound email', async () => {
    setupQueryMock([], [{ id: MESSAGE_ID, receivedAt: RECEIVED_AT }]);

    await handler(buildBatch([{ personId: PERSON_ID, messageId: MESSAGE_ID }]));

    const messageQueries = queryMock.mock.calls.filter(
      ([query]) => query.messages,
    );
    expect(messageQueries).toHaveLength(1);
    expect(messageQueries[0][0].messages.__args.filter).toEqual({
      id: { in: [MESSAGE_ID] },
    });
    expect(mutationMock.mock.calls[0][0].createPeople.__args.data).toEqual([
      {
        id: PERSON_ID,
        lastContactAt: RECEIVED_AT,
        lastContactById: null,
        lastContactItemMessageId: MESSAGE_ID,
        lastContactItemCalendarEventId: null,
        lastInboundAt: RECEIVED_AT,
        lastEmailId: MESSAGE_ID,
      },
    ]);
  });

  it('counts an inbound app channel message as a contact but not as the last email', async () => {
    setupQueryMock([
      {
        messageId: MESSAGE_ID,
        role: 'FROM',
        workspaceMemberId: null,
        message: {
          receivedAt: RECEIVED_AT,
          headerMessageId: 'app:linkedin:channel:external-1',
          messageChannelMessageAssociations: {
            edges: [
              { node: { direction: 'INCOMING', accountOwnerId: MEMBER_ID } },
            ],
          },
        },
      },
    ]);

    await handler(buildBatch([{ personId: PERSON_ID, messageId: MESSAGE_ID }]));

    expect(mutationMock.mock.calls[0][0].createPeople.__args.data).toEqual([
      {
        id: PERSON_ID,
        lastContactAt: RECEIVED_AT,
        lastContactById: MEMBER_ID,
        lastContactItemMessageId: MESSAGE_ID,
        lastContactItemCalendarEventId: null,
        lastInboundAt: RECEIVED_AT,
      },
    ]);
  });

  it('takes the direction of an app channel message from its channel association', async () => {
    setupQueryMock([
      {
        messageId: MESSAGE_ID,
        role: 'FROM',
        workspaceMemberId: null,
        message: {
          receivedAt: RECEIVED_AT,
          headerMessageId: 'app:whatsapp:channel:external-2',
          messageChannelMessageAssociations: {
            edges: [
              { node: { direction: 'OUTGOING', accountOwnerId: MEMBER_ID } },
            ],
          },
        },
      },
    ]);

    await handler(buildBatch([{ personId: PERSON_ID, messageId: MESSAGE_ID }]));

    expect(mutationMock.mock.calls[0][0].createPeople.__args.data).toEqual([
      {
        id: PERSON_ID,
        lastContactAt: RECEIVED_AT,
        lastContactById: MEMBER_ID,
        lastContactItemMessageId: MESSAGE_ID,
        lastContactItemCalendarEventId: null,
        lastOutboundAt: RECEIVED_AT,
      },
    ]);
  });

  it('enqueues the batch as one job paced by the limiter', async () => {
    await enqueueHandler(
      buildBatch([
        { personId: PERSON_ID, messageId: MESSAGE_ID },
        { personId: PERSON_ID, messageId: MESSAGE_ID },
        { personId: null, messageId: OLDER_MESSAGE_ID },
      ]),
    );

    expect(queryMock).not.toHaveBeenCalled();
    expect(enqueueJobsMock.mock.calls).toEqual([
      [
        {
          logicFunctionUniversalIdentifier:
            applyInteractions.config.universalIdentifier,
          jobs: [
            {
              payload: {
                kind: 'message',
                links: [{ personId: PERSON_ID, messageId: MESSAGE_ID }],
              },
            },
          ],
          limiter: { max: 20, durationMs: 60_000 },
          retryLimit: 3,
        },
      ],
    ]);
  });
});
