import { CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

const { enqueueJobsMock } = vi.hoisted(() => ({ enqueueJobsMock: vi.fn() }));
vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));

import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  MEETING_SLOT_REACHED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import applyMeetingInteractions from 'src/logic-functions/apply-meeting-interactions';
import applyMessageInteractions from 'src/logic-functions/apply-message-interactions';
import onCalendarInteraction from 'src/logic-functions/on-calendar-interaction';
import onMeetingHorizonReached from 'src/logic-functions/on-meeting-horizon-reached';
import onMeetingSlotReached from 'src/logic-functions/on-meeting-slot-reached';
import onEmailInteraction from 'src/logic-functions/on-email-interaction';
import onOpportunityCreated from 'src/logic-functions/on-opportunity-created';
import onOpportunityUpdated from 'src/logic-functions/on-opportunity-updated';
import onPersonUpdated from 'src/logic-functions/on-person-updated';
import { createPacedClient } from 'src/utils/create-paced-client';
import { buildPersonAggregates } from 'src/utils/person-last-contact-aggregation';

type Handler = (payload: unknown) => Promise<void>;

// Runs an event handler, then the paced job it enqueued, as the queue would.
const withEnqueuedJob =
  (
    enqueueHandler: Handler,
    job: { config: { universalIdentifier: string; handler: unknown } },
  ): Handler =>
  async (batch) => {
    const previousCallCount = enqueueJobsMock.mock.calls.length;

    await enqueueHandler(batch);

    for (const [input] of enqueueJobsMock.mock.calls.slice(previousCallCount)) {
      if (
        input.logicFunctionUniversalIdentifier === job.config.universalIdentifier
      ) {
        await (job.config.handler as Handler)(input.jobs[0].payload);
      }
    }
  };

const calendarHandler = withEnqueuedJob(
  onCalendarInteraction.config.handler as Handler,
  applyMeetingInteractions,
);
const meetingSlotHandler = onMeetingSlotReached.config.handler as (payload: {
  slotStart: string;
  slotEnd: string;
}) => Promise<void>;
const meetingHorizonHandler = onMeetingHorizonReached.config
  .handler as () => Promise<void>;
const emailHandler = withEnqueuedJob(
  onEmailInteraction.config.handler as Handler,
  applyMessageInteractions,
);
const opportunityCreatedHandler = onOpportunityCreated.config.handler as (
  batch: unknown,
) => Promise<void>;
const opportunityUpdatedHandler = onOpportunityUpdated.config.handler as (
  batch: unknown,
) => Promise<void>;
const personUpdatedHandler = onPersonUpdated.config.handler as (
  batch: unknown,
) => Promise<void>;

const buildBatch = (name: string, recordId: string, properties: object) => ({
  name,
  events: [{ recordId, properties }],
});

const emailBatch = (personId: string, messageId: string) =>
  buildBatch('messageParticipant.updated', 'unused-participant-id', {
    updatedFields: ['personId'],
    after: { id: 'unused-participant-id', personId, messageId },
  });

const calendarBatch = (
  participantId: string,
  personId: string,
  calendarEventId: string,
) =>
  buildBatch('calendarEventParticipant.updated', participantId, {
    updatedFields: ['personId'],
    after: { id: participantId, personId, calendarEventId },
  });

const ADMIN_ROLE_LABEL = 'Admin';
// API keys get 100 requests a minute on servers that keep the default rate limit
const FIXTURE_CALL_INTERVAL_MS = 650;

// CI passes a user token, which cannot write channel records, so fixtures are written with a test API key
const createFixtureApiKey = async (): Promise<{
  apiKeyId: string;
  token: string;
}> => {
  const metadataClient = new MetadataApiClient();
  const { getRoles } = await metadataClient.query({
    getRoles: { id: true, label: true, canBeAssignedToApiKeys: true },
  });
  const adminRole = getRoles.find(
    (role: { label: string; canBeAssignedToApiKeys: boolean }) =>
      role.label === ADMIN_ROLE_LABEL && role.canBeAssignedToApiKeys,
  );

  if (!isDefined(adminRole)) {
    throw new Error('No admin role that can be assigned to API keys');
  }

  const expiresAt = new Date(Date.now() + DAY_IN_MS).toISOString();
  const { createApiKey } = await metadataClient.mutation({
    createApiKey: {
      __args: {
        input: {
          name: '[test-last-contact] fixtures',
          expiresAt,
          roleId: adminRole.id,
        },
      },
      id: true,
    },
  });

  try {
    const { generateApiKeyToken } = await metadataClient.mutation({
      generateApiKeyToken: {
        __args: { apiKeyId: createApiKey.id, expiresAt },
        token: true,
      },
    });

    return { apiKeyId: createApiKey.id, token: generateApiKeyToken.token };
  } catch (error) {
    await revokeFixtureApiKey(createApiKey.id);
    throw error;
  }
};

const revokeFixtureApiKey = async (apiKeyId: string): Promise<void> => {
  await new MetadataApiClient().mutation({
    revokeApiKey: { __args: { input: { id: apiKeyId } }, id: true },
  });
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const requireId = (id: string | null | undefined, what: string): string => {
  if (!id) throw new Error(`${what} returned no id`);
  return id;
};

const asTime = (value: string | null | undefined): number | null =>
  value ? new Date(value).getTime() : null;

const createPerson = async (client: CoreApiClient): Promise<string> => {
  const result = await client.mutation({
    createPerson: {
      __args: {
        data: {
          name: { firstName: 'Test', lastName: `LastContact-${Date.now()}` },
        },
      },
      id: true,
    },
  });

  return requireId(result.createPerson?.id, 'createPerson');
};

const createCompany = async (client: CoreApiClient): Promise<string> => {
  const result = await client.mutation({
    createCompany: {
      __args: { data: { name: `[test-last-contact] company ${Date.now()}` } },
      id: true,
    },
  });

  return requireId(result.createCompany?.id, 'createCompany');
};

const createOpportunity = async (
  client: CoreApiClient,
  {
    pointOfContactId,
    companyId,
  }: { pointOfContactId?: string; companyId?: string },
): Promise<string> => {
  const result = await client.mutation({
    createOpportunity: {
      __args: {
        data: {
          name: `[test-last-contact] opportunity ${Date.now()}`,
          ...(pointOfContactId ? { pointOfContactId } : {}),
          ...(companyId ? { companyId } : {}),
        },
      },
      id: true,
    },
  });

  return requireId(result.createOpportunity?.id, 'createOpportunity');
};

const setPersonCompany = async (
  client: CoreApiClient,
  { personId, companyId }: { personId: string; companyId: string },
): Promise<void> => {
  await client.mutation({
    updatePerson: {
      __args: { id: personId, data: { companyId } },
      id: true,
    },
  });
};

type RelatedLastContact = {
  lastContactAt: string | null;
  lastContactItemMessageId: string | null;
  lastContactItemCalendarEventId: string | null;
};

const getRelatedLastContact = async (
  client: CoreApiClient,
  objectNameSingular: 'company' | 'opportunity',
  recordId: string,
): Promise<RelatedLastContact> => {
  const result = await client.query({
    [objectNameSingular]: {
      __args: { filter: { id: { eq: recordId } } },
      id: true,
      lastContactAt: true,
      lastContactItemMessage: { id: true },
      lastContactItemCalendarEvent: { id: true },
    },
  });

  const record = result[objectNameSingular] as {
    lastContactAt?: string | null;
    lastContactItemMessage?: { id: string } | null;
    lastContactItemCalendarEvent?: { id: string } | null;
  } | null;

  return {
    lastContactAt: record?.lastContactAt ?? null,
    lastContactItemMessageId: record?.lastContactItemMessage?.id ?? null,
    lastContactItemCalendarEventId:
      record?.lastContactItemCalendarEvent?.id ?? null,
  };
};

type CalendarEventParticipantSnapshot = {
  id: string;
  handle?: string | null;
  displayName?: string | null;
  isOrganizer?: boolean | null;
  responseStatus?: string | null;
  personId?: string | null;
  workspaceMemberId?: string | null;
};

type MessageParticipantSnapshot = {
  id: string;
  role?: string | null;
  handle?: string | null;
  displayName?: string | null;
  personId?: string | null;
  workspaceMemberId?: string | null;
};

type BorrowedCalendarEvent = {
  id: string;
  startsAt: string | null;
  endsAt: string | null;
  isCanceled: boolean | null;
  participants: CalendarEventParticipantSnapshot[];
};

type BorrowedMessage = {
  id: string;
  receivedAt: string | null;
  isDraft: boolean | null;
  participants: MessageParticipantSnapshot[];
};

const CALENDAR_EVENT_PARTICIPANT_SELECTION = {
  id: true,
  handle: true,
  displayName: true,
  isOrganizer: true,
  responseStatus: true,
  personId: true,
  workspaceMemberId: true,
};

const MESSAGE_PARTICIPANT_SELECTION = {
  id: true,
  role: true,
  handle: true,
  displayName: true,
  personId: true,
  workspaceMemberId: true,
};

// API keys can no longer create messages or calendar events, so tests borrow seeded ones and restore them
const availableCalendarEventIds: string[] = [];
const availableMessageIds: string[] = [];
const borrowedCalendarEvents: BorrowedCalendarEvent[] = [];
const borrowedMessages: BorrowedMessage[] = [];

const discoverSeededRecords = async (client: CoreApiClient): Promise<void> => {
  const { calendarEvents } = await client.query({
    calendarEvents: {
      __args: { first: 200 },
      edges: { node: { id: true } },
    },
  });

  availableCalendarEventIds.push(
    ...(calendarEvents?.edges ?? []).map(
      (edge: { node: { id: string } }) => edge.node.id,
    ),
  );

  // An outgoing association or an account owner would decide direction and owner instead of the test's participants
  const { messageChannelMessageAssociations } = await client.query({
    messageChannelMessageAssociations: {
      __args: {
        filter: {
          direction: { eq: 'INCOMING' },
          accountOwnerId: { is: 'NULL' },
        },
        first: 200,
      },
      edges: { node: { messageId: true } },
    },
  });

  const messageIds: string[] = (messageChannelMessageAssociations?.edges ?? [])
    .map((edge: { node: { messageId?: string | null } }) => edge.node.messageId)
    .filter((messageId: string | null | undefined): messageId is string =>
      isDefined(messageId),
    );

  availableMessageIds.push(...new Set(messageIds));
};

// Write access is granted by a separate sync, so wait until a no-op update of each participant goes through
const waitForChannelRecordsWriteAccess = async (
  client: CoreApiClient,
): Promise<void> => {
  await vi.waitFor(
    async () => {
      const { calendarEventParticipants, messageParticipants } =
        await client.query({
          calendarEventParticipants: {
            __args: { first: 1 },
            edges: { node: { id: true, displayName: true } },
          },
          messageParticipants: {
            __args: { first: 1 },
            edges: { node: { id: true, displayName: true } },
          },
        });
      const calendarEventParticipant =
        calendarEventParticipants?.edges?.[0]?.node;
      const messageParticipant = messageParticipants?.edges?.[0]?.node;

      if (
        !isDefined(calendarEventParticipant) ||
        !isDefined(messageParticipant)
      ) {
        throw new Error('No seeded participants to probe write access with');
      }

      await client.mutation({
        updateCalendarEventParticipant: {
          __args: {
            id: calendarEventParticipant.id,
            data: { displayName: calendarEventParticipant.displayName },
          },
          id: true,
        },
      });
      await client.mutation({
        updateMessageParticipant: {
          __args: {
            id: messageParticipant.id,
            data: { displayName: messageParticipant.displayName },
          },
          id: true,
        },
      });
    },
    { timeout: 180_000, interval: 2_000 },
  );
};

const takeSeededId = ({
  ids,
  recordName,
}: {
  ids: string[];
  recordName: string;
}): string => {
  const id = ids.shift();

  if (!isDefined(id)) {
    throw new Error(`No seeded ${recordName} left to borrow`);
  }

  return id;
};

const createCalendarEvent = async (
  client: CoreApiClient,
  { startsAt, isCanceled = false }: { startsAt: string; isCanceled?: boolean },
): Promise<string> => {
  const id = takeSeededId({
    ids: availableCalendarEventIds,
    recordName: 'calendar event',
  });
  const { calendarEvent } = await client.query({
    calendarEvent: {
      __args: { filter: { id: { eq: id } } },
      startsAt: true,
      endsAt: true,
      isCanceled: true,
      calendarEventParticipants: {
        edges: { node: CALENDAR_EVENT_PARTICIPANT_SELECTION },
      },
    },
  });
  if (!isDefined(calendarEvent)) {
    throw new Error(`Seeded calendar event ${id} not found`);
  }

  const participants = (
    calendarEvent.calendarEventParticipants?.edges ?? []
  ).map((edge: { node: CalendarEventParticipantSnapshot }) => edge.node);

  borrowedCalendarEvents.push({
    id,
    startsAt: calendarEvent.startsAt ?? null,
    endsAt: calendarEvent.endsAt ?? null,
    isCanceled: calendarEvent.isCanceled ?? null,
    participants,
  });

  if (participants.length > 0) {
    await client.mutation({
      destroyCalendarEventParticipants: {
        __args: {
          filter: {
            id: {
              in: participants.map(
                (participant: { id: string }) => participant.id,
              ),
            },
          },
        },
        id: true,
      },
    });
  }

  await client.mutation({
    updateCalendarEvent: {
      __args: {
        id,
        data: {
          startsAt,
          endsAt: new Date(Date.parse(startsAt) + 60 * 60 * 1000).toISOString(),
          isCanceled,
        },
      },
      id: true,
    },
  });

  return id;
};

const createCalendarEventParticipant = async (
  client: CoreApiClient,
  {
    calendarEventId,
    personId,
    workspaceMemberId,
    isOrganizer,
  }: {
    calendarEventId: string;
    personId?: string;
    workspaceMemberId?: string;
    isOrganizer?: boolean;
  },
): Promise<string> => {
  const result = await client.mutation({
    createCalendarEventParticipant: {
      __args: {
        data: {
          calendarEventId,
          ...(personId ? { personId } : {}),
          ...(workspaceMemberId ? { workspaceMemberId } : {}),
          ...(isOrganizer !== undefined ? { isOrganizer } : {}),
        },
      },
      id: true,
    },
  });

  return requireId(
    result.createCalendarEventParticipant?.id,
    'createCalendarEventParticipant',
  );
};

let cachedWorkspaceMemberId: string | undefined;

const getWorkspaceMemberId = async (client: CoreApiClient): Promise<string> => {
  if (cachedWorkspaceMemberId) {
    return cachedWorkspaceMemberId;
  }

  const result = await client.query({
    workspaceMembers: {
      __args: { first: 1 },
      edges: { node: { id: true } },
    },
  });

  const workspaceMemberId = result.workspaceMembers?.edges?.[0]?.node?.id;

  if (!workspaceMemberId) {
    throw new Error('No workspace member found in the test workspace');
  }

  cachedWorkspaceMemberId = workspaceMemberId;

  return workspaceMemberId;
};

const createMessage = async (
  client: CoreApiClient,
  { receivedAt }: { receivedAt: string },
): Promise<string> => {
  const id = takeSeededId({ ids: availableMessageIds, recordName: 'message' });
  const { message } = await client.query({
    message: {
      __args: { filter: { id: { eq: id } } },
      receivedAt: true,
      isDraft: true,
      messageParticipants: { edges: { node: MESSAGE_PARTICIPANT_SELECTION } },
    },
  });
  if (!isDefined(message)) {
    throw new Error(`Seeded message ${id} not found`);
  }

  const participants = (message.messageParticipants?.edges ?? []).map(
    (edge: { node: MessageParticipantSnapshot }) => edge.node,
  );

  borrowedMessages.push({
    id,
    receivedAt: message.receivedAt ?? null,
    isDraft: message.isDraft ?? null,
    participants,
  });

  if (participants.length > 0) {
    await client.mutation({
      destroyMessageParticipants: {
        __args: {
          filter: {
            id: {
              in: participants.map(
                (participant: { id: string }) => participant.id,
              ),
            },
          },
        },
        id: true,
      },
    });
  }

  await client.mutation({
    updateMessage: {
      __args: { id, data: { receivedAt, isDraft: false } },
      id: true,
    },
  });

  return id;
};

const restoreBorrowedRecords = async (client: CoreApiClient): Promise<void> => {
  for (const { id, participants, ...data } of borrowedCalendarEvents) {
    await client.mutation({
      updateCalendarEvent: { __args: { id, data }, id: true },
    });

    if (participants.length > 0) {
      await client.mutation({
        createCalendarEventParticipants: {
          __args: {
            data: participants.map((participant) => ({
              ...participant,
              calendarEventId: id,
            })),
          },
          id: true,
        },
      });
    }
  }
  borrowedCalendarEvents.length = 0;

  for (const { id, participants, ...data } of borrowedMessages) {
    await client.mutation({
      updateMessage: { __args: { id, data }, id: true },
    });

    if (participants.length > 0) {
      await client.mutation({
        createMessageParticipants: {
          __args: {
            data: participants.map((participant) => ({
              ...participant,
              messageId: id,
            })),
          },
          id: true,
        },
      });
    }
  }
  borrowedMessages.length = 0;
};

const createMessageParticipant = async (
  client: CoreApiClient,
  {
    messageId,
    role = 'FROM',
    personId,
    workspaceMemberId,
  }: {
    messageId: string;
    role?: string;
    personId?: string;
    workspaceMemberId?: string;
  },
): Promise<string> => {
  const result = await client.mutation({
    createMessageParticipant: {
      __args: {
        data: {
          messageId,
          role,
          ...(personId ? { personId } : {}),
          ...(workspaceMemberId ? { workspaceMemberId } : {}),
        },
      },
      id: true,
    },
  });

  return requireId(
    result.createMessageParticipant?.id,
    'createMessageParticipant',
  );
};

type PersonLastContact = {
  lastContactAt: string | null;
  lastContactById: string | null;
  lastContactItemMessageId: string | null;
  lastContactItemCalendarEventId: string | null;
  lastOutboundAt: string | null;
  lastInboundAt: string | null;
  lastEmailId: string | null;
  lastMeetingId: string | null;
};

const getPersonLastContact = async (
  client: CoreApiClient,
  personId: string,
): Promise<PersonLastContact> => {
  const result = await client.query({
    person: {
      __args: { filter: { id: { eq: personId } } },
      id: true,
      lastContactAt: true,
      lastContactById: true,
      lastOutboundAt: true,
      lastInboundAt: true,
      lastContactItemMessage: { id: true },
      lastContactItemCalendarEvent: { id: true },
      lastEmail: { id: true },
      lastMeeting: { id: true },
    },
  });

  const person = result.person as {
    lastContactAt?: string | null;
    lastContactById?: string | null;
    lastOutboundAt?: string | null;
    lastInboundAt?: string | null;
    lastContactItemMessage?: { id: string } | null;
    lastContactItemCalendarEvent?: { id: string } | null;
    lastEmail?: { id: string } | null;
    lastMeeting?: { id: string } | null;
  } | null;

  return {
    lastContactAt: person?.lastContactAt ?? null,
    lastContactById: person?.lastContactById ?? null,
    lastContactItemMessageId: person?.lastContactItemMessage?.id ?? null,
    lastContactItemCalendarEventId:
      person?.lastContactItemCalendarEvent?.id ?? null,
    lastOutboundAt: person?.lastOutboundAt ?? null,
    lastInboundAt: person?.lastInboundAt ?? null,
    lastEmailId: person?.lastEmail?.id ?? null,
    lastMeetingId: person?.lastMeeting?.id ?? null,
  };
};

const getPersonTimelineDiffFieldNames = async (
  client: CoreApiClient,
  personId: string,
): Promise<string[]> => {
  const result = await client.query({
    timelineActivities: {
      __args: { filter: { targetPersonId: { eq: personId } } },
      edges: { node: { properties: true } },
    },
  });

  const edges = (
    result.timelineActivities as {
      edges?: {
        node: { properties?: { diff?: Record<string, unknown> } | null };
      }[];
    } | null
  )?.edges;

  return (edges ?? []).flatMap(({ node }) =>
    Object.keys(node.properties?.diff ?? {}),
  );
};

const TIMELINE_POLL_TIMEOUT_MS = 30_000;
const TIMELINE_POLL_INTERVAL_MS = 500;

// Timeline activities are written async by the worker, so an empty timeline proves nothing; a later field write gives the check something to wait for.
const waitForPersonTimelineDiffFieldName = async (
  client: CoreApiClient,
  { personId, fieldName }: { personId: string; fieldName: string },
): Promise<string[]> => {
  const deadline = Date.now() + TIMELINE_POLL_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const fieldNames = await getPersonTimelineDiffFieldNames(client, personId);

    if (fieldNames.includes(fieldName)) {
      return fieldNames;
    }

    await new Promise((resolve) =>
      setTimeout(resolve, TIMELINE_POLL_INTERVAL_MS),
    );
  }

  throw new Error(
    `No timeline activity for ${fieldName} on person ${personId} after ${TIMELINE_POLL_TIMEOUT_MS}ms`,
  );
};

const expectColumns = (
  actual: PersonLastContact,
  expected: {
    lastContactAt: string | null;
    lastContactById: string | null;
    itemMessageId: string | null;
    itemCalendarEventId: string | null;
    lastOutboundAt: string | null;
    lastInboundAt: string | null;
    lastEmailId: string | null;
    lastMeetingId: string | null;
  },
): void => {
  expect(asTime(actual.lastContactAt)).toBe(asTime(expected.lastContactAt));
  expect(actual.lastContactById).toBe(expected.lastContactById);
  expect(actual.lastContactItemMessageId).toBe(expected.itemMessageId);
  expect(actual.lastContactItemCalendarEventId).toBe(
    expected.itemCalendarEventId,
  );
  expect(asTime(actual.lastOutboundAt)).toBe(asTime(expected.lastOutboundAt));
  expect(asTime(actual.lastInboundAt)).toBe(asTime(expected.lastInboundAt));
  expect(actual.lastEmailId).toBe(expected.lastEmailId);
  expect(actual.lastMeetingId).toBe(expected.lastMeetingId);
};

describe('App installation', () => {
  it('should find the installed app in the applications list', async () => {
    const client = new MetadataApiClient();

    const result = await client.query({
      findManyApplications: {
        id: true,
        name: true,
        universalIdentifier: true,
      },
    });

    const matchingApplication = result.findManyApplications.find(
      (application: { universalIdentifier: string }) =>
        application.universalIdentifier === APPLICATION_UNIVERSAL_IDENTIFIER,
    );

    expect(matchingApplication).toBeDefined();
  });
});

describe('last contact handlers', () => {
  let client: CoreApiClient;

  const createdParticipantIds: string[] = [];
  const createdMessageParticipantIds: string[] = [];
  const createdCalendarEventIds: string[] = [];
  const createdMessageIds: string[] = [];
  const createdPersonIds: string[] = [];
  const createdOpportunityIds: string[] = [];
  const createdCompanyIds: string[] = [];

  const createLinkedMessage = async (
    receivedAt: string,
    personId: string,
  ): Promise<string> => {
    const messageId = await createMessage(client, { receivedAt });
    createdMessageIds.push(messageId);
    const participantId = await createMessageParticipant(client, {
      messageId,
      personId,
    });
    createdMessageParticipantIds.push(participantId);

    return messageId;
  };

  const recordEmail = async ({
    personId,
    workspaceMemberId,
    receivedAt,
    direction,
  }: {
    personId: string;
    workspaceMemberId: string;
    receivedAt: string;
    direction: 'outbound' | 'inbound';
  }): Promise<string> => {
    const messageId = await createMessage(client, { receivedAt });
    createdMessageIds.push(messageId);

    const memberRole = direction === 'outbound' ? 'FROM' : 'TO';
    const personRole = direction === 'outbound' ? 'TO' : 'FROM';

    // The installed app reacts to the person's participant, so the team member must already be on the message
    createdMessageParticipantIds.push(
      await createMessageParticipant(client, {
        messageId,
        role: memberRole,
        workspaceMemberId,
      }),
    );
    createdMessageParticipantIds.push(
      await createMessageParticipant(client, {
        messageId,
        role: personRole,
        personId,
      }),
    );

    await emailHandler(emailBatch(personId, messageId));

    return messageId;
  };

  const recordMeeting = async ({
    personId,
    workspaceMemberId,
    startsAt,
  }: {
    personId: string;
    workspaceMemberId: string;
    startsAt: string;
  }): Promise<string> => {
    const calendarEventId = await createCalendarEvent(client, { startsAt });
    createdCalendarEventIds.push(calendarEventId);
    createdParticipantIds.push(
      await createCalendarEventParticipant(client, {
        calendarEventId,
        personId,
      }),
    );
    createdParticipantIds.push(
      await createCalendarEventParticipant(client, {
        calendarEventId,
        workspaceMemberId,
        isOrganizer: true,
      }),
    );

    await calendarHandler(
      calendarBatch('unused-participant-id', personId, calendarEventId),
    );

    return calendarEventId;
  };

  let fixtureApiKey: { apiKeyId: string; token: string } | undefined;

  const createFixtureClient = (): CoreApiClient => {
    if (!isDefined(fixtureApiKey)) {
      throw new Error('The fixture API key was not created');
    }

    return createPacedClient(
      new CoreApiClient({
        headers: { Authorization: `Bearer ${fixtureApiKey.token}` },
      }),
      FIXTURE_CALL_INTERVAL_MS,
    );
  };

  beforeAll(async () => {
    fixtureApiKey = await createFixtureApiKey();
    const setupClient = createFixtureClient();

    // Channel visibility rules are synced in the background after the server starts
    await vi.waitFor(
      () =>
        setupClient.query({
          messages: { __args: { first: 1 }, edges: { node: { id: true } } },
          calendarEvents: {
            __args: { first: 1 },
            edges: { node: { id: true } },
          },
        }),
      { timeout: 180_000, interval: 2_000 },
    );
    await waitForChannelRecordsWriteAccess(setupClient);
    await discoverSeededRecords(setupClient);
  }, 420_000);

  afterAll(async () => {
    if (isDefined(fixtureApiKey)) {
      await revokeFixtureApiKey(fixtureApiKey.apiKeyId);
    }
  });

  beforeEach(() => {
    client = createFixtureClient();
  });

  afterEach(async () => {
    for (const id of createdParticipantIds) {
      await client
        .mutation({
          destroyCalendarEventParticipant: { __args: { id }, id: true },
        })
        .catch(() => {});
    }
    createdParticipantIds.length = 0;

    for (const id of createdMessageParticipantIds) {
      await client
        .mutation({ destroyMessageParticipant: { __args: { id }, id: true } })
        .catch(() => {});
    }
    createdMessageParticipantIds.length = 0;

    createdCalendarEventIds.length = 0;
    createdMessageIds.length = 0;
    await restoreBorrowedRecords(client);

    for (const id of createdOpportunityIds) {
      await client
        .mutation({ destroyOpportunity: { __args: { id }, id: true } })
        .catch(() => {});
    }
    createdOpportunityIds.length = 0;

    for (const id of createdPersonIds) {
      await client
        .mutation({ destroyPerson: { __args: { id }, id: true } })
        .catch(() => {});
    }
    createdPersonIds.length = 0;

    for (const id of createdCompanyIds) {
      await client
        .mutation({ destroyCompany: { __args: { id }, id: true } })
        .catch(() => {});
    }
    createdCompanyIds.length = 0;
  });

  it('should expose a lastContactAt field on people, unset by default', async () => {
    const personId = await createPerson(client);
    createdPersonIds.push(personId);

    expect(
      (await getPersonLastContact(client, personId)).lastContactAt,
    ).toBeNull();
  });

  it('should set lastContactAt to the event startsAt when a person attended a past calendar event', async () => {
    const startsAt = new Date(Date.now() - DAY_IN_MS).toISOString();
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const calendarEventId = await createCalendarEvent(client, { startsAt });
    createdCalendarEventIds.push(calendarEventId);
    const participantId = await createCalendarEventParticipant(client, {
      calendarEventId,
      personId,
    });
    createdParticipantIds.push(participantId);

    await calendarHandler(
      calendarBatch(participantId, personId, calendarEventId),
    );

    const lastContact = await getPersonLastContact(client, personId);
    expect(asTime(lastContact.lastContactAt)).toBe(asTime(startsAt));
    expect(lastContact.lastContactItemCalendarEventId).toBe(calendarEventId);
    expect(lastContact.lastContactItemMessageId).toBeNull();
  });

  it('should not set lastContactAt when the calendar event is in the future', async () => {
    const startsAt = new Date(Date.now() + DAY_IN_MS).toISOString();
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const calendarEventId = await createCalendarEvent(client, { startsAt });
    createdCalendarEventIds.push(calendarEventId);
    const participantId = await createCalendarEventParticipant(client, {
      calendarEventId,
      personId,
    });
    createdParticipantIds.push(participantId);

    enqueueJobsMock.mockClear();
    enqueueJobsMock.mockResolvedValue({ enqueued: true });

    await calendarHandler(
      calendarBatch(participantId, personId, calendarEventId),
    );

    expect(
      (await getPersonLastContact(client, personId)).lastContactAt,
    ).toBeNull();
    expect(enqueueJobsMock).toHaveBeenCalledTimes(2);
    expect(enqueueJobsMock.mock.calls[1][0]).toMatchObject({
      logicFunctionUniversalIdentifier:
        MEETING_SLOT_REACHED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    });
    const [{ payload }] = enqueueJobsMock.mock.calls[1][0].jobs;
    expect(asTime(payload.slotStart)).toBeLessThanOrEqual(asTime(startsAt)!);
    expect(asTime(payload.slotEnd)).toBeGreaterThan(asTime(startsAt)!);
  });

  it('should apply the meetings of a slot once it is reached', async () => {
    const startsAt = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const calendarEventId = await createCalendarEvent(client, { startsAt });
    createdCalendarEventIds.push(calendarEventId);
    const participantId = await createCalendarEventParticipant(client, {
      calendarEventId,
      personId,
    });
    createdParticipantIds.push(participantId);

    await meetingSlotHandler({
      slotStart: new Date(Date.parse(startsAt) - 60 * 1000).toISOString(),
      slotEnd: new Date(Date.parse(startsAt) + 60 * 1000).toISOString(),
    });

    const lastContact = await getPersonLastContact(client, personId);
    expect(asTime(lastContact.lastContactAt)).toBe(asTime(startsAt));
    expect(lastContact.lastContactItemCalendarEventId).toBe(calendarEventId);
  });

  it('should schedule upcoming person meetings when the horizon is reached', async () => {
    const startsAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const calendarEventId = await createCalendarEvent(client, { startsAt });
    createdCalendarEventIds.push(calendarEventId);
    const participantId = await createCalendarEventParticipant(client, {
      calendarEventId,
      personId,
    });
    createdParticipantIds.push(participantId);

    enqueueJobsMock.mockClear();
    enqueueJobsMock.mockResolvedValue({ enqueued: true });

    await meetingHorizonHandler();

    const scheduledSlots = enqueueJobsMock.mock.calls
      .map(([input]) => input)
      .filter(
        (input) =>
          input.logicFunctionUniversalIdentifier ===
          MEETING_SLOT_REACHED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      )
      .map((input) => input.jobs[0].payload);
    expect(
      scheduledSlots.some(
        ({ slotStart, slotEnd }) =>
          asTime(slotStart)! <= asTime(startsAt)! &&
          asTime(slotEnd)! > asTime(startsAt)!,
      ),
    ).toBe(true);
  });

  it('should not set lastContactAt when the past calendar event is canceled', async () => {
    const startsAt = new Date(Date.now() - DAY_IN_MS).toISOString();
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const calendarEventId = await createCalendarEvent(client, {
      startsAt,
      isCanceled: true,
    });
    createdCalendarEventIds.push(calendarEventId);
    const participantId = await createCalendarEventParticipant(client, {
      calendarEventId,
      personId,
    });
    createdParticipantIds.push(participantId);

    await calendarHandler(
      calendarBatch(participantId, personId, calendarEventId),
    );

    expect(
      (await getPersonLastContact(client, personId)).lastContactAt,
    ).toBeNull();
  });

  it('should set lastContactAt to the message receivedAt when a person is matched on an email', async () => {
    const receivedAt = new Date(Date.now() - DAY_IN_MS).toISOString();
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const messageId = await createLinkedMessage(receivedAt, personId);

    await emailHandler(emailBatch(personId, messageId));

    const lastContact = await getPersonLastContact(client, personId);
    expect(asTime(lastContact.lastContactAt)).toBe(asTime(receivedAt));
    expect(lastContact.lastContactItemMessageId).toBe(messageId);
    expect(lastContact.lastContactItemCalendarEventId).toBeNull();
  });

  it('should not overwrite a newer lastContactAt with an older interaction', async () => {
    const newerReceivedAt = new Date(Date.now() - DAY_IN_MS).toISOString();
    const olderReceivedAt = new Date(Date.now() - 3 * DAY_IN_MS).toISOString();
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const newerMessageId = await createLinkedMessage(newerReceivedAt, personId);
    const olderMessageId = await createLinkedMessage(olderReceivedAt, personId);

    await emailHandler(emailBatch(personId, newerMessageId));
    await emailHandler(emailBatch(personId, olderMessageId));

    expect(
      asTime((await getPersonLastContact(client, personId)).lastContactAt),
    ).toBe(asTime(newerReceivedAt));
  });

  it('computes all columns for a single sent (outbound) email', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const receivedAt = new Date(Date.now() - 5 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt,
      direction: 'outbound',
    });

    expectColumns(await getPersonLastContact(client, personId), {
      lastContactAt: receivedAt,
      lastContactById: workspaceMemberId,
      itemMessageId: messageId,
      itemCalendarEventId: null,
      lastOutboundAt: receivedAt,
      lastInboundAt: null,
      lastEmailId: messageId,
      lastMeetingId: null,
    });
  });

  it('aggregates a person backfill from nested participants', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const receivedAt = new Date(Date.now() - 5 * DAY_IN_MS).toISOString();
    const startsAt = new Date(Date.now() - 7 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt,
      direction: 'outbound',
    });
    const calendarEventId = await recordMeeting({
      personId,
      workspaceMemberId,
      startsAt,
    });

    const aggregate = (await buildPersonAggregates(client, [personId])).get(
      personId,
    );

    expect(aggregate?.lastEmail?.id).toBe(messageId);
    expect(aggregate?.lastMeeting?.id).toBe(calendarEventId);
    expect(aggregate?.lastContactById).toBe(workspaceMemberId);
    expect(asTime(aggregate?.lastOutboundAt)).toBe(asTime(receivedAt));
    expect(asTime(aggregate?.lastInboundAt)).toBe(asTime(startsAt));
  });

  it('keeps last contact writes off the person timeline', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const receivedAt = new Date(Date.now() - 5 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt,
      direction: 'outbound',
    });

    expect((await getPersonLastContact(client, personId)).lastEmailId).toBe(
      messageId,
    );

    await client.mutation({
      updatePerson: {
        __args: { id: personId, data: { jobTitle: 'Timeline control' } },
        id: true,
      },
    });

    const timelineFieldNames = await waitForPersonTimelineDiffFieldName(
      client,
      { personId, fieldName: 'jobTitle' },
    );

    for (const fieldName of [
      'lastContactAt',
      'lastContactBy',
      'lastContactById',
      'lastContactItemMessage',
      'lastContactItemMessageId',
      'lastOutboundAt',
      'lastEmail',
      'lastEmailId',
    ]) {
      expect(timelineFieldNames).not.toContain(fieldName);
    }
  });

  it('computes all columns for a single received (inbound) email', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const receivedAt = new Date(Date.now() - 5 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt,
      direction: 'inbound',
    });

    expectColumns(await getPersonLastContact(client, personId), {
      lastContactAt: receivedAt,
      lastContactById: workspaceMemberId,
      itemMessageId: messageId,
      itemCalendarEventId: null,
      lastOutboundAt: null,
      lastInboundAt: receivedAt,
      lastEmailId: messageId,
      lastMeetingId: null,
    });
  });

  it('computes all columns for a single meeting (counts as both directions)', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const startsAt = new Date(Date.now() - 5 * DAY_IN_MS).toISOString();

    const calendarEventId = await recordMeeting({
      personId,
      workspaceMemberId,
      startsAt,
    });

    expectColumns(await getPersonLastContact(client, personId), {
      lastContactAt: startsAt,
      lastContactById: workspaceMemberId,
      itemMessageId: null,
      itemCalendarEventId: calendarEventId,
      lastOutboundAt: startsAt,
      lastInboundAt: startsAt,
      lastEmailId: null,
      lastMeetingId: calendarEventId,
    });
  });

  it('computes columns through an inbound email, then a later meeting, then a later outbound email', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const inboundAt = new Date(Date.now() - 5 * DAY_IN_MS).toISOString();
    const meetingAt = new Date(Date.now() - 4 * DAY_IN_MS).toISOString();
    const outboundAt = new Date(Date.now() - 3 * DAY_IN_MS).toISOString();

    const inboundMessageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt: inboundAt,
      direction: 'inbound',
    });

    expectColumns(await getPersonLastContact(client, personId), {
      lastContactAt: inboundAt,
      lastContactById: workspaceMemberId,
      itemMessageId: inboundMessageId,
      itemCalendarEventId: null,
      lastOutboundAt: null,
      lastInboundAt: inboundAt,
      lastEmailId: inboundMessageId,
      lastMeetingId: null,
    });

    const calendarEventId = await recordMeeting({
      personId,
      workspaceMemberId,
      startsAt: meetingAt,
    });

    expectColumns(await getPersonLastContact(client, personId), {
      lastContactAt: meetingAt,
      lastContactById: workspaceMemberId,
      itemMessageId: null,
      itemCalendarEventId: calendarEventId,
      lastOutboundAt: meetingAt,
      lastInboundAt: meetingAt,
      lastEmailId: inboundMessageId,
      lastMeetingId: calendarEventId,
    });

    const outboundMessageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt: outboundAt,
      direction: 'outbound',
    });

    expectColumns(await getPersonLastContact(client, personId), {
      lastContactAt: outboundAt,
      lastContactById: workspaceMemberId,
      itemMessageId: outboundMessageId,
      itemCalendarEventId: null,
      lastOutboundAt: outboundAt,
      lastInboundAt: meetingAt,
      lastEmailId: outboundMessageId,
      lastMeetingId: calendarEventId,
    });
  });

  it("sets the company and opportunity last contact from a related person's email", async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const companyId = await createCompany(client);
    createdCompanyIds.push(companyId);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    await setPersonCompany(client, { personId, companyId });
    const opportunityId = await createOpportunity(client, {
      pointOfContactId: personId,
      companyId,
    });
    createdOpportunityIds.push(opportunityId);
    const receivedAt = new Date(Date.now() - 2 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt,
      direction: 'outbound',
    });

    const companyContact = await getRelatedLastContact(
      client,
      'company',
      companyId,
    );
    expect(asTime(companyContact.lastContactAt)).toBe(asTime(receivedAt));
    expect(companyContact.lastContactItemMessageId).toBe(messageId);
    expect(companyContact.lastContactItemCalendarEventId).toBeNull();

    const opportunityContact = await getRelatedLastContact(
      client,
      'opportunity',
      opportunityId,
    );
    expect(asTime(opportunityContact.lastContactAt)).toBe(asTime(receivedAt));
    expect(opportunityContact.lastContactItemMessageId).toBe(messageId);
  });

  it("lets a later meeting supersede an email on the company's last contact", async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const companyId = await createCompany(client);
    createdCompanyIds.push(companyId);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    await setPersonCompany(client, { personId, companyId });
    const emailAt = new Date(Date.now() - 3 * DAY_IN_MS).toISOString();
    const meetingAt = new Date(Date.now() - 2 * DAY_IN_MS).toISOString();

    await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt: emailAt,
      direction: 'outbound',
    });
    const calendarEventId = await recordMeeting({
      personId,
      workspaceMemberId,
      startsAt: meetingAt,
    });

    const companyContact = await getRelatedLastContact(
      client,
      'company',
      companyId,
    );
    expect(asTime(companyContact.lastContactAt)).toBe(asTime(meetingAt));
    expect(companyContact.lastContactItemCalendarEventId).toBe(calendarEventId);
    expect(companyContact.lastContactItemMessageId).toBeNull();
  });

  it('does not overwrite a company last contact with an older interaction', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const companyId = await createCompany(client);
    createdCompanyIds.push(companyId);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    await setPersonCompany(client, { personId, companyId });
    const newerAt = new Date(Date.now() - DAY_IN_MS).toISOString();
    const olderAt = new Date(Date.now() - 3 * DAY_IN_MS).toISOString();

    const newerMessageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt: newerAt,
      direction: 'outbound',
    });
    await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt: olderAt,
      direction: 'inbound',
    });

    const companyContact = await getRelatedLastContact(
      client,
      'company',
      companyId,
    );
    expect(asTime(companyContact.lastContactAt)).toBe(asTime(newerAt));
    expect(companyContact.lastContactItemMessageId).toBe(newerMessageId);
  });

  it('lets a later meeting supersede an earlier outbound email', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const emailAt = new Date(Date.now() - 5 * DAY_IN_MS).toISOString();
    const meetingAt = new Date(Date.now() - 4 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt: emailAt,
      direction: 'outbound',
    });
    const calendarEventId = await recordMeeting({
      personId,
      workspaceMemberId,
      startsAt: meetingAt,
    });

    expectColumns(await getPersonLastContact(client, personId), {
      lastContactAt: meetingAt,
      lastContactById: workspaceMemberId,
      itemMessageId: null,
      itemCalendarEventId: calendarEventId,
      lastOutboundAt: meetingAt,
      lastInboundAt: meetingAt,
      lastEmailId: messageId,
      lastMeetingId: calendarEventId,
    });
  });

  it('computes an opportunity last contact from its point of contact on creation', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const receivedAt = new Date(Date.now() - 2 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt,
      direction: 'outbound',
    });

    const opportunityId = await createOpportunity(client, {
      pointOfContactId: personId,
    });
    createdOpportunityIds.push(opportunityId);

    await opportunityCreatedHandler(
      buildBatch('opportunity.created', opportunityId, {
        after: { id: opportunityId },
      }),
    );

    const opportunityContact = await getRelatedLastContact(
      client,
      'opportunity',
      opportunityId,
    );
    expect(asTime(opportunityContact.lastContactAt)).toBe(asTime(receivedAt));
    expect(opportunityContact.lastContactItemMessageId).toBe(messageId);
    expect(opportunityContact.lastContactItemCalendarEventId).toBeNull();
  });

  it('recomputes an opportunity last contact when the point of contact changes', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const contactedPersonId = await createPerson(client);
    createdPersonIds.push(contactedPersonId);
    const uncontactedPersonId = await createPerson(client);
    createdPersonIds.push(uncontactedPersonId);
    const receivedAt = new Date(Date.now() - 2 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId: contactedPersonId,
      workspaceMemberId,
      receivedAt,
      direction: 'outbound',
    });

    const opportunityId = await createOpportunity(client, {
      pointOfContactId: uncontactedPersonId,
    });
    createdOpportunityIds.push(opportunityId);

    await client.mutation({
      updateOpportunity: {
        __args: {
          id: opportunityId,
          data: { pointOfContactId: contactedPersonId },
        },
        id: true,
      },
    });
    await opportunityUpdatedHandler(
      buildBatch('opportunity.updated', opportunityId, {
        updatedFields: ['pointOfContactId'],
        before: { id: opportunityId },
        after: { id: opportunityId },
      }),
    );

    const opportunityContact = await getRelatedLastContact(
      client,
      'opportunity',
      opportunityId,
    );
    expect(asTime(opportunityContact.lastContactAt)).toBe(asTime(receivedAt));
    expect(opportunityContact.lastContactItemMessageId).toBe(messageId);
  });

  it('recomputes a company last contact when a person joins it after being contacted', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const companyId = await createCompany(client);
    createdCompanyIds.push(companyId);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    const receivedAt = new Date(Date.now() - 2 * DAY_IN_MS).toISOString();

    const messageId = await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt,
      direction: 'outbound',
    });

    await setPersonCompany(client, { personId, companyId });
    await personUpdatedHandler(
      buildBatch('person.updated', personId, {
        updatedFields: ['companyId'],
        before: { id: personId, companyId: null },
        after: { id: personId, companyId },
      }),
    );

    const companyContact = await getRelatedLastContact(
      client,
      'company',
      companyId,
    );
    expect(asTime(companyContact.lastContactAt)).toBe(asTime(receivedAt));
    expect(companyContact.lastContactItemMessageId).toBe(messageId);
    expect(companyContact.lastContactItemCalendarEventId).toBeNull();
  });

  it('clears a company last contact when its only contacted person leaves', async () => {
    const workspaceMemberId = await getWorkspaceMemberId(client);
    const companyId = await createCompany(client);
    createdCompanyIds.push(companyId);
    const personId = await createPerson(client);
    createdPersonIds.push(personId);
    await setPersonCompany(client, { personId, companyId });
    const receivedAt = new Date(Date.now() - 2 * DAY_IN_MS).toISOString();

    await recordEmail({
      personId,
      workspaceMemberId,
      receivedAt,
      direction: 'outbound',
    });

    await client.mutation({
      updatePerson: {
        __args: { id: personId, data: { companyId: null } },
        id: true,
      },
    });
    await personUpdatedHandler(
      buildBatch('person.updated', personId, {
        updatedFields: ['companyId'],
        before: { id: personId, companyId },
        after: { id: personId, companyId: null },
      }),
    );

    const companyContact = await getRelatedLastContact(
      client,
      'company',
      companyId,
    );
    expect(companyContact.lastContactAt).toBeNull();
    expect(companyContact.lastContactItemMessageId).toBeNull();
    expect(companyContact.lastContactItemCalendarEventId).toBeNull();
  });
});
