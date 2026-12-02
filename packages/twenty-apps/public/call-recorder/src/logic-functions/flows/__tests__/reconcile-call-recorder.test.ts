import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { computeCallRecordingIdForMeeting } from 'src/logic-functions/domain/compute-call-recording-id-for-meeting.util';
import { reconcileCallRecorderForCalendarEventIds } from 'src/logic-functions/flows/reconcile-call-recorder.util';

const enqueueJobsMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));

const metadataQueryMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class {
    query = metadataQueryMock;
  },
}));

const fetchMock = vi.fn();

const NOW = new Date('2026-01-01T12:00:00.000Z');
const WORKSPACE_ID = '123e4567-e89b-12d3-a456-426614174000';
const FUTURE_STARTS_AT = '2026-01-01T13:00:00.000Z';
const FUTURE_RECALL_BOT_JOIN_AT = '2026-01-01T12:59:00.000Z';
const FUTURE_ENDS_AT = '2026-01-01T14:00:00.000Z';
const RECALL_API_BASE_URL = 'https://us-west-2.recall.ai/api/v1';

const buildAccessToken = (payload: Record<string, unknown>): string =>
  [
    Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url'),
    Buffer.from(JSON.stringify(payload)).toString('base64url'),
    'signature',
  ].join('.');

type RecallFetchCall = [
  requestUrl: string,
  requestInit: {
    method: string;
    headers: Record<string, string>;
    body?: string;
  },
];

const recallFetchCalls = (method: string): RecallFetchCall[] =>
  (fetchMock.mock.calls as RecallFetchCall[]).filter(
    ([, requestInit]) => requestInit.method === method,
  );

const recallBotCreateCalls = (): RecallFetchCall[] => recallFetchCalls('POST');
const recallBotUpdateCalls = (): RecallFetchCall[] => recallFetchCalls('PATCH');
const recallBotDeleteCalls = (): RecallFetchCall[] =>
  recallFetchCalls('DELETE');

const buildCustomerSyncCallRecordingId = (
  startsAt: string = FUTURE_STARTS_AT,
): string =>
  computeCallRecordingIdForMeeting(
    `link:meet.google.com/customer-sync:${startsAt}`,
  );

type CalendarEventNode = {
  id: string;
  title?: string | null;
  isCanceled?: boolean | null;
  startsAt?: string | null;
  endsAt?: string | null;
  iCalUid?: string | null;
  conferenceLink?: { primaryLinkUrl?: string | null } | null;
  description?: string | null;
  callRecorderPreference?: string | null;
  calendarChannelEventAssociations?: {
    edges: { node: { calendarChannelId: string } }[];
  };
};

type CallRecordingNode = {
  id: string;
  title?: string | null;
  status?: string | null;
  recordingRequestStatus?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  calendarEventId?: string | null;
  externalBotId?: string | null;
  botScheduleAttemptedAt?: string | null;
  externalRecordingId?: string | null;
  callRecorderFailureReason?: string | null;
};

const matchesCallRecordingFilter = (
  callRecording: CallRecordingNode,
  filter: Record<string, { eq?: unknown; in?: unknown[]; is?: 'NULL' }>,
): boolean =>
  Object.entries(filter).every(([field, condition]) => {
    const value = callRecording[field as keyof CallRecordingNode] ?? null;

    if (condition.is === 'NULL') {
      return value === null || value === '';
    }

    if (condition.in !== undefined) {
      return condition.in.includes(value);
    }

    if ('eq' in condition) {
      return value === condition.eq;
    }

    throw new Error(
      `Unhandled filter on ${field}: ${JSON.stringify(condition)}`,
    );
  });

type FakeCoreApiClientFixture = {
  calendarEvents: CalendarEventNode[];
  callRecordings?: CallRecordingNode[];
};

class FakeCoreApiClient {
  calendarEvents: CalendarEventNode[];
  callRecordings: CallRecordingNode[];
  mutations: Array<{ name: string; args: unknown }> = [];

  constructor({
    calendarEvents,
    callRecordings = [],
  }: FakeCoreApiClientFixture) {
    this.calendarEvents = calendarEvents;
    this.callRecordings = callRecordings;
  }

  async query(query: any): Promise<any> {
    if (query.calendarEvents !== undefined) {
      return {
        calendarEvents: buildConnection(
          this.filterCalendarEvents(query.calendarEvents.__args.filter),
        ),
      };
    }

    if (query.callRecordings !== undefined) {
      const filter = query.callRecordings.__args.filter;

      if (filter.id?.in !== undefined) {
        return {
          callRecordings: buildConnection(
            this.callRecordings.filter((callRecording) =>
              filter.id.in.includes(callRecording.id),
            ),
          ),
        };
      }

      return {
        callRecordings: buildConnection(
          this.callRecordings.filter((callRecording) =>
            filter.calendarEventId.in.includes(callRecording.calendarEventId),
          ),
        ),
      };
    }

    throw new Error(`Unhandled query: ${JSON.stringify(query)}`);
  }

  async mutation(mutation: any): Promise<any> {
    if (mutation.createCallRecording !== undefined) {
      const data = mutation.createCallRecording.__args.data;

      if (this.callRecordings.some((candidate) => candidate.id === data.id)) {
        throw new Error(`Duplicate call recording id ${data.id}`);
      }

      const createdCallRecording = { ...data };

      this.callRecordings.push(createdCallRecording);
      this.mutations.push({
        name: 'createCallRecording',
        args: data,
      });

      return {
        createCallRecording: {
          id: createdCallRecording.id,
        },
      };
    }

    if (mutation.updateCallRecordings !== undefined) {
      const { filter, data } = mutation.updateCallRecordings.__args;
      const matchingCallRecordings = this.callRecordings.filter(
        (callRecording) => matchesCallRecordingFilter(callRecording, filter),
      );

      matchingCallRecordings.forEach((callRecording) => {
        Object.assign(callRecording, data);
        this.mutations.push({
          name: 'updateCallRecording',
          args: { id: callRecording.id, data },
        });
      });

      return {
        updateCallRecordings: matchingCallRecordings.map(({ id }) => ({ id })),
      };
    }

    if (mutation.updateCallRecording !== undefined) {
      const { id, data } = mutation.updateCallRecording.__args;
      const callRecording = this.callRecordings.find(
        (candidate) => candidate.id === id,
      );

      if (callRecording === undefined) {
        throw new Error(`Could not find call recording ${id}`);
      }

      Object.assign(callRecording, data);
      this.mutations.push({
        name: 'updateCallRecording',
        args: { id, data },
      });

      return {
        updateCallRecording: {
          id,
        },
      };
    }

    if (mutation.updateCalendarEvents !== undefined) {
      const { filter, data } = mutation.updateCalendarEvents.__args;
      const updatedCalendarEvents = this.calendarEvents.filter(
        (calendarEvent) =>
          filter.id.in.includes(calendarEvent.id) &&
          (filter.callRecorderPreference.is === 'NULL'
            ? (calendarEvent.callRecorderPreference ?? null) === null
            : calendarEvent.callRecorderPreference ===
              filter.callRecorderPreference.eq),
      );

      for (const calendarEvent of updatedCalendarEvents) {
        Object.assign(calendarEvent, data);
      }

      this.mutations.push({
        name: 'updateCalendarEvents',
        args: { filter, data },
      });

      return {
        updateCalendarEvents: updatedCalendarEvents.map(({ id }) => ({ id })),
      };
    }

    throw new Error(`Unhandled mutation: ${JSON.stringify(mutation)}`);
  }

  private filterCalendarEvents(filter: any): CalendarEventNode[] {
    if (filter.id?.in !== undefined) {
      return this.calendarEvents.filter((calendarEvent) =>
        filter.id.in.includes(calendarEvent.id),
      );
    }

    if (filter.startsAt?.in !== undefined) {
      return this.calendarEvents.filter((calendarEvent) =>
        filter.startsAt.in.includes(calendarEvent.startsAt),
      );
    }

    throw new Error(
      `Unhandled calendar event filter: ${JSON.stringify(filter)}`,
    );
  }
}

const buildConnection = <Node>(nodes: Node[]) => ({
  pageInfo: {
    hasNextPage: false,
    endCursor: undefined,
  },
  edges: nodes.map((node) => ({ node })),
});

const buildCalendarEvent = (
  overrides: Partial<CalendarEventNode> = {},
): CalendarEventNode => ({
  id: 'calendar-event-1',
  title: 'Customer Sync',
  isCanceled: false,
  startsAt: FUTURE_STARTS_AT,
  endsAt: FUTURE_ENDS_AT,
  iCalUid: 'calendar-event-uid',
  conferenceLink: {
    primaryLinkUrl: 'https://meet.google.com/customer-sync',
  },
  callRecorderPreference: 'ON',
  calendarChannelEventAssociations: {
    edges: [{ node: { calendarChannelId: 'calendar-channel-1' } }],
  },
  ...overrides,
});

const buildScheduledLegacyCallRecording = ({
  id,
  calendarEventId = 'calendar-event-1',
  externalBotId = 'recall-bot-legacy',
}: {
  id: string;
  calendarEventId?: string;
  externalBotId?: string;
}): CallRecordingNode => ({
  id,
  title: 'Customer Sync',
  status: 'SCHEDULED',
  recordingRequestStatus: 'REQUESTED',
  calendarEventId,
  externalBotId,
});

const TEAMS_MEETING_IDENTITY =
  'teams.microsoft.com/l/meetup-join/19%3ameeting_zmfrzvrocmvhzelk%40thread.v2/0';

const buildTeamsMeetingCalendarCopies = (): CalendarEventNode[] => {
  const meetupJoinLink =
    'https://teams.microsoft.com/l/meetup-join/19%3ameeting_ZmFrZVRocmVhZElk%40thread.v2/0?context=%7b%7d';
  const shortLink =
    'https://teams.microsoft.com/meet/12345678901234?p=passcode';
  const description = `Join: ${shortLink}\nSystem reference<${meetupJoinLink}>`;

  return [
    buildCalendarEvent({
      conferenceLink: { primaryLinkUrl: meetupJoinLink },
      description,
    }),
    buildCalendarEvent({
      id: 'calendar-event-2',
      conferenceLink: { primaryLinkUrl: shortLink },
      description,
    }),
  ];
};

const buildMemberVariables = ({
  userWorkspaceId,
  value,
}: {
  userWorkspaceId: string;
  value: string;
}) => ({
  userWorkspaceId,
  variables: [{ key: 'CALL_RECORDER_MEMBER_RECORDING_PREFERENCE', value }],
});

const buildFakeCoreApiClient = (
  fixture: FakeCoreApiClientFixture,
): FakeCoreApiClient => new FakeCoreApiClient(fixture);

describe('reconcileCallRecorderForCalendarEventIds', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv(
      'TWENTY_APP_ACCESS_TOKEN',
      buildAccessToken({ workspaceId: WORKSPACE_ID }),
    );
    vi.stubEnv('RECALL_API_KEY', 'recall-api-key');
    vi.stubEnv('RECALL_REGION', 'us-west-2');
    vi.stubEnv('CALL_RECORDER_STYLE', 'NONE');
    enqueueJobsMock.mockReset();
    metadataQueryMock.mockReset().mockResolvedValue({
      calendarChannels: [
        {
          id: 'calendar-channel-1',
          handle: 'ada@acme.com',
          connectedAccount: { userWorkspaceId: 'user-workspace-1' },
        },
      ],
      myUserApplicationVariables: [
        buildMemberVariables({
          userWorkspaceId: 'user-workspace-1',
          value: 'ALL',
        }),
      ],
    });
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async (requestUrl: string, requestInit: RequestInit) => {
        if (requestInit.method === 'POST' || requestInit.method === 'PATCH') {
          return new Response(JSON.stringify({ id: 'recall-bot-1' }), {
            status: 200,
          });
        }

        if (requestInit.method === 'DELETE') {
          return new Response(null, { status: 204 });
        }

        throw new Error(`Unhandled fetch: ${requestInit.method} ${requestUrl}`);
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('creates a scheduled call recording when the policy requests a bot', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(client.callRecordings).toEqual([
      {
        id: buildCustomerSyncCallRecordingId(),
        title: 'Customer Sync',
        status: 'SCHEDULED',
        recordingRequestStatus: 'REQUESTED',
        calendarEventId: 'calendar-event-1',
        externalBotId: 'recall-bot-1',
        botScheduleAttemptedAt: NOW.toISOString(),
        botScheduleIdempotencyKey: expect.any(String),
      },
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
    const [createBotUrl, createBotInit] = recallBotCreateCalls()[0];
    expect(createBotUrl).toBe(`${RECALL_API_BASE_URL}/bot/`);
    expect(createBotInit.headers).toEqual(
      expect.objectContaining({ Authorization: 'Token recall-api-key' }),
    );
    expect(JSON.parse(createBotInit.body ?? '')).toEqual(
      expect.objectContaining({
        meeting_url: 'https://meet.google.com/customer-sync',
        join_at: FUTURE_RECALL_BOT_JOIN_AT,
        metadata: {
          twentyWorkspaceId: WORKSPACE_ID,
          twentyCallRecordingId: buildCustomerSyncCallRecordingId(),
        },
      }),
    );
  });

  it('creates a scheduled call recording with a fallback title when the calendar title is unavailable', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent({ title: undefined })],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        title: 'Call recording - Jan 1, 2026, 1:00 PM UTC',
        status: 'SCHEDULED',
        recordingRequestStatus: 'REQUESTED',
      }),
    ]);
  });

  it('creates a scheduled call recording for the default ON preference', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent({ callRecorderPreference: null })],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
  });

  it('marks a blank preference Auto when it books a bot', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent({ callRecorderPreference: null })],
    });

    await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(client.calendarEvents[0].callRecorderPreference).toBe('AUTO');
  });

  it('leaves an On set by hand as it is when it books a bot', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent({ callRecorderPreference: 'ON' })],
    });

    await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(client.calendarEvents[0].callRecorderPreference).toBe('ON');
  });

  it('clears an Auto once the meeting no longer earns a bot', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          isCanceled: true,
          callRecorderPreference: 'AUTO',
        }),
      ],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(),
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(client.calendarEvents[0].callRecorderPreference).toBeNull();
  });

  it.each([
    ['is canceled', { isCanceled: true }],
    [
      'starts beyond the scheduling horizon',
      {
        startsAt: '2026-01-08T13:00:00.000Z',
        endsAt: '2026-01-08T14:00:00.000Z',
      },
    ],
  ])(
    'keeps an On set by hand on a meeting that %s',
    async (_situation, calendarEventOverrides) => {
      const client = buildFakeCoreApiClient({
        calendarEvents: [
          buildCalendarEvent({
            ...calendarEventOverrides,
            callRecorderPreference: 'ON',
          }),
        ],
      });

      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: ['calendar-event-1'],
        now: NOW,
      });

      expect(recallBotCreateCalls()).toEqual([]);
      expect(client.calendarEvents[0].callRecorderPreference).toBe('ON');
    },
  );

  it('books no bot for a meeting with no preference that is on no member calendar', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          callRecorderPreference: null,
          calendarChannelEventAssociations: { edges: [] },
        }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([expect.objectContaining({ action: 'SKIPPED' })]);
    expect(recallBotCreateCalls()).toEqual([]);
    expect(client.callRecordings).toEqual([]);
  });

  it('books no bot for a meeting whose member chose to record none', async () => {
    metadataQueryMock.mockResolvedValue({
      calendarChannels: [
        {
          id: 'calendar-channel-1',
          handle: 'ada@acme.com',
          connectedAccount: { userWorkspaceId: 'user-workspace-1' },
        },
      ],
      myUserApplicationVariables: [
        buildMemberVariables({
          userWorkspaceId: 'user-workspace-1',
          value: 'NONE',
        }),
      ],
    });
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent({ callRecorderPreference: null })],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([expect.objectContaining({ action: 'SKIPPED' })]);
    expect(recallBotCreateCalls()).toEqual([]);
    expect(client.calendarEvents[0].callRecorderPreference).toBeNull();
  });

  it('books a bot for a meeting on no member calendar once its preference is ON', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          calendarChannelEventAssociations: { edges: [] },
        }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([expect.objectContaining({ action: 'CREATED' })]);
    expect(recallBotCreateCalls()).toHaveLength(1);
  });

  it('creates a recording for an in-progress meeting that has not ended', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          callRecorderPreference: null,
          startsAt: '2026-01-01T11:30:00.000Z',
          endsAt: '2026-01-01T13:00:00.000Z',
        }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: buildCustomerSyncCallRecordingId(
          '2026-01-01T11:30:00.000Z',
        ),
      }),
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
  });

  it('updates an existing in-progress recording without updating its dispatched bot', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          callRecorderPreference: null,
          title: 'Updated Customer Sync',
          startsAt: '2026-01-01T11:30:00.000Z',
          endsAt: '2026-01-01T13:00:00.000Z',
        }),
      ],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId('2026-01-01T11:30:00.000Z'),
          title: 'Old Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'UPDATED',
        callRecordingId: buildCustomerSyncCallRecordingId(
          '2026-01-01T11:30:00.000Z',
        ),
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        title: 'Updated Customer Sync',
        recordingRequestStatus: 'REQUESTED',
      }),
    ]);
    expect(recallBotUpdateCalls()).toEqual([]);
  });

  it('updates an existing policy-managed scheduled call recording', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          title: 'Updated Customer Sync',
        }),
      ],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(),
          title: 'Old Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'UPDATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: buildCustomerSyncCallRecordingId(),
        title: 'Updated Customer Sync',
        status: 'SCHEDULED',
        recordingRequestStatus: 'REQUESTED',
        startedAt: FUTURE_STARTS_AT,
        endedAt: FUTURE_ENDS_AT,
        calendarEventId: 'calendar-event-1',
        externalBotId: 'recall-bot-1',
      }),
    ]);
    expect(recallBotUpdateCalls()).toHaveLength(1);
    const [updateBotUrl, updateBotInit] = recallBotUpdateCalls()[0];
    expect(updateBotUrl).toBe(`${RECALL_API_BASE_URL}/bot/recall-bot-1/`);
    expect(JSON.parse(updateBotInit.body ?? '')).toEqual(
      expect.objectContaining({
        meeting_url: 'https://meet.google.com/customer-sync',
        join_at: FUTURE_RECALL_BOT_JOIN_AT,
        metadata: {
          twentyWorkspaceId: WORKSPACE_ID,
          twentyCallRecordingId: buildCustomerSyncCallRecordingId(),
        },
      }),
    );
    expect(enqueueJobsMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        jobs: [
          {
            jobId: `credit-check.${buildCustomerSyncCallRecordingId()}.recall-bot-1.${new Date(FUTURE_RECALL_BOT_JOIN_AT).getTime()}.${new Date('2026-01-01T12:44:00.000Z').getTime()}`,
            payload: {
              callRecordingId: buildCustomerSyncCallRecordingId(),
              bookedJoinAt: FUTURE_RECALL_BOT_JOIN_AT,
            },
          },
        ],
      }),
    );
  });

  it('replaces a stale visible title with the fallback title when the calendar title becomes unavailable', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent({ title: undefined })],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(),
          title: 'Old Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'UPDATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        title: 'Call recording - Jan 1, 2026, 1:00 PM UTC',
        status: 'SCHEDULED',
        recordingRequestStatus: 'REQUESTED',
      }),
    ]);
  });

  it('clears recordingOn before an enqueue failure and re-arms the canceled request on retry', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          isCanceled: true,
          callRecorderPreference: 'AUTO',
        }),
      ],
      callRecordings: [
        {
          id: 'call-recording-1',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          calendarEventId: 'calendar-event-1',
          botScheduleAttemptedAt: NOW.toISOString(),
        },
      ],
    });
    const enqueueError = new Error('queue unavailable');
    enqueueJobsMock.mockRejectedValueOnce(enqueueError);
    const reconcile = () =>
      reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: ['calendar-event-1'],
        now: NOW,
      });

    await expect(reconcile()).rejects.toThrow(enqueueError.message);
    expect(client.callRecordings[0].recordingRequestStatus).toBe('CANCELED');
    expect(client.calendarEvents[0].callRecorderPreference).toBeNull();

    enqueueJobsMock.mockClear();
    await reconcile();
    expect(enqueueJobsMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        jobs: [
          expect.objectContaining({
            payload: { callRecordingId: 'call-recording-1', attempt: 0 },
          }),
        ],
      }),
    );
  });

  it('cancels an existing scheduled request when the policy no longer requests a bot', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          callRecorderPreference: 'OFF',
        }),
      ],
      callRecordings: [
        {
          id: 'call-recording-1',
          title: 'Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CANCELED',
        callRecordingId: 'call-recording-1',
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: 'call-recording-1',
        recordingRequestStatus: 'CANCELED',
        externalBotId: null,
      }),
    ]);
    expect(recallBotDeleteCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-1/`,
    ]);
  });

  it('persists the cancel intent and leaves the bot for recovery when the Recall cancel fails', async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ detail: 'server error' }), {
        status: 500,
      }),
    );

    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          callRecorderPreference: 'OFF',
        }),
      ],
      callRecordings: [
        {
          id: 'call-recording-1',
          title: 'Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const resultPromise = reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    await vi.runAllTimersAsync();

    const result = await resultPromise;

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CANCELED',
        callRecordingId: 'call-recording-1',
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: 'call-recording-1',
        recordingRequestStatus: 'CANCELED',
        externalBotId: 'recall-bot-1',
      }),
    ]);
  });

  it('does not reset the status or update the bot of a recording whose bot is already live', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          title: 'Renamed Customer Sync',
        }),
      ],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(),
          title: 'Customer Sync',
          status: 'JOINING',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'UPDATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: buildCustomerSyncCallRecordingId(),
        title: 'Renamed Customer Sync',
        status: 'JOINING',
      }),
    ]);
    expect(recallBotUpdateCalls()).toEqual([]);
  });

  it('resets a NOT_RECORDED recording to SCHEDULED and clears its reason for an upcoming meeting', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(),
          title: 'Customer Sync',
          status: 'NOT_RECORDED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
          callRecorderFailureReason: 'timeout_exceeded_noone_joined',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'UPDATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: buildCustomerSyncCallRecordingId(),
        status: 'SCHEDULED',
        callRecorderFailureReason: null,
      }),
    ]);
  });

  it('creates a single recording when duplicate synced rows share the same real meeting', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent(),
        buildCalendarEvent({
          id: 'calendar-event-2',
          iCalUid: 'calendar-event-uid-from-other-channel',
        }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(client.callRecordings).toHaveLength(1);
    expect(recallBotCreateCalls()).toHaveLength(1);
  });

  it('replaces a bot booked under a pre-canonical key with one booked under the new key', async () => {
    const legacyCallRecordingId = computeCallRecordingIdForMeeting(
      `link:us02web.zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
    );
    const callRecordingId = computeCallRecordingIdForMeeting(
      `link:zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
    );
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          conferenceLink: {
            primaryLinkUrl: 'https://us02web.zoom.us/j/123456789?pwd=abc',
          },
        }),
      ],
      callRecordings: [
        buildScheduledLegacyCallRecording({ id: legacyCallRecordingId }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({ action: 'CREATED', callRecordingId }),
    ]);
    expect(recallBotDeleteCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-legacy/`,
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: legacyCallRecordingId,
        recordingRequestStatus: 'CANCELED',
      }),
      expect.objectContaining({
        id: callRecordingId,
        recordingRequestStatus: 'REQUESTED',
        externalBotId: 'recall-bot-1',
      }),
    ]);
    expect(enqueueJobsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        jobs: expect.arrayContaining([
          expect.objectContaining({
            payload: expect.objectContaining({
              callRecordingId: legacyCallRecordingId,
            }),
          }),
        ]),
      }),
    );
  });

  it('keeps a bot booked under a pre-canonical key that is about to join', async () => {
    const SOON_STARTS_AT = '2026-01-01T12:05:00.000Z';
    const legacyCallRecordingId = computeCallRecordingIdForMeeting(
      `link:us02web.zoom.us/j/123456789:${SOON_STARTS_AT}`,
    );
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          startsAt: SOON_STARTS_AT,
          conferenceLink: {
            primaryLinkUrl: 'https://us02web.zoom.us/j/123456789?pwd=abc',
          },
        }),
      ],
      callRecordings: [
        buildScheduledLegacyCallRecording({ id: legacyCallRecordingId }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'UPDATED',
        callRecordingId: legacyCallRecordingId,
      }),
    ]);
    expect(recallBotCreateCalls()).toHaveLength(0);
    expect(recallBotDeleteCalls()).toHaveLength(0);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: legacyCallRecordingId,
        recordingRequestStatus: 'REQUESTED',
        externalBotId: 'recall-bot-legacy',
      }),
    ]);
  });

  it('keeps one bot when the calendar copy a pre-canonical booking came from is removed', async () => {
    const callRecordingId = computeCallRecordingIdForMeeting(
      `link:zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
    );
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          conferenceLink: { primaryLinkUrl: 'https://zoom.us/j/123456789' },
        }),
        buildCalendarEvent({
          id: 'calendar-event-2',
          iCalUid: 'calendar-event-uid-from-other-channel',
          conferenceLink: {
            primaryLinkUrl: 'https://us02web.zoom.us/j/123456789',
          },
        }),
      ],
      callRecordings: [
        buildScheduledLegacyCallRecording({
          id: computeCallRecordingIdForMeeting(
            `link:us02web.zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
          ),
          calendarEventId: 'calendar-event-2',
        }),
      ],
    });

    await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1', 'calendar-event-2'],
      now: NOW,
    });

    client.calendarEvents = client.calendarEvents.filter(
      (calendarEvent) => calendarEvent.id !== 'calendar-event-2',
    );

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      removedOccurrences: [
        {
          calendarEventId: 'calendar-event-2',
          realMeetingKey: `link:zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
          startsAt: FUTURE_STARTS_AT,
        },
      ],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({ action: 'UPDATED', callRecordingId }),
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
    expect(
      client.callRecordings.filter(
        (callRecording) => callRecording.recordingRequestStatus === 'REQUESTED',
      ),
    ).toEqual([expect.objectContaining({ id: callRecordingId })]);
  });

  it('replaces every bot booked under pre-canonical keys of the same meeting with one bot', async () => {
    const callRecordingId = computeCallRecordingIdForMeeting(
      `link:zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
    );
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          conferenceLink: {
            primaryLinkUrl: 'https://us02web.zoom.us/j/123456789',
          },
        }),
        buildCalendarEvent({
          id: 'calendar-event-2',
          iCalUid: 'calendar-event-uid-from-other-channel',
          conferenceLink: {
            primaryLinkUrl: 'https://us06web.zoom.us/j/123456789',
          },
        }),
      ],
      callRecordings: [
        buildScheduledLegacyCallRecording({
          id: computeCallRecordingIdForMeeting(
            `link:us02web.zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
          ),
          externalBotId: 'recall-bot-legacy-1',
        }),
        buildScheduledLegacyCallRecording({
          id: computeCallRecordingIdForMeeting(
            `link:us06web.zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
          ),
          calendarEventId: 'calendar-event-2',
          externalBotId: 'recall-bot-legacy-2',
        }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1', 'calendar-event-2'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({ action: 'CREATED', callRecordingId }),
    ]);
    expect(
      recallBotDeleteCalls()
        .map(([requestUrl]) => requestUrl)
        .sort(),
    ).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-legacy-1/`,
      `${RECALL_API_BASE_URL}/bot/recall-bot-legacy-2/`,
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
  });

  it('replaces a bot booked under a pre-canonical key when the meeting already has one under the new key', async () => {
    const callRecordingId = computeCallRecordingIdForMeeting(
      `link:zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
    );
    const legacyCallRecordingId = computeCallRecordingIdForMeeting(
      `link:us02web.zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
    );
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          conferenceLink: { primaryLinkUrl: 'https://zoom.us/j/123456789' },
        }),
        buildCalendarEvent({
          id: 'calendar-event-2',
          iCalUid: 'calendar-event-uid-from-other-channel',
          conferenceLink: {
            primaryLinkUrl: 'https://us02web.zoom.us/j/123456789',
          },
        }),
      ],
      callRecordings: [
        buildScheduledLegacyCallRecording({
          id: callRecordingId,
          externalBotId: 'recall-bot-current',
        }),
        buildScheduledLegacyCallRecording({
          id: legacyCallRecordingId,
          calendarEventId: 'calendar-event-2',
        }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1', 'calendar-event-2'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({ action: 'UPDATED', callRecordingId }),
    ]);
    expect(recallBotDeleteCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-legacy/`,
    ]);
    expect(recallBotCreateCalls()).toHaveLength(0);
    expect(
      client.callRecordings.filter(
        (callRecording) => callRecording.recordingRequestStatus === 'REQUESTED',
      ),
    ).toEqual([expect.objectContaining({ id: callRecordingId })]);
  });

  it('books one bot for a Teams meeting whose calendar copies carry its long and short links', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: buildTeamsMeetingCalendarCopies(),
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1', 'calendar-event-2'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: computeCallRecordingIdForMeeting(
          `link:${TEAMS_MEETING_IDENTITY}:${FUTURE_STARTS_AT}`,
        ),
      }),
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
  });

  it('cancels the short-link bot of a Teams meeting booked before its copies shared a key', async () => {
    const callRecordingId = computeCallRecordingIdForMeeting(
      `link:${TEAMS_MEETING_IDENTITY}:${FUTURE_STARTS_AT}`,
    );
    const client = buildFakeCoreApiClient({
      calendarEvents: buildTeamsMeetingCalendarCopies(),
      callRecordings: [
        buildScheduledLegacyCallRecording({
          id: callRecordingId,
          externalBotId: 'recall-bot-outlook-copy',
        }),
        buildScheduledLegacyCallRecording({
          id: computeCallRecordingIdForMeeting(
            `link:teams.microsoft.com/meet/12345678901234:${FUTURE_STARTS_AT}`,
          ),
          calendarEventId: 'calendar-event-2',
          externalBotId: 'recall-bot-google-copy',
        }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1', 'calendar-event-2'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({ action: 'UPDATED', callRecordingId }),
    ]);
    expect(recallBotDeleteCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-google-copy/`,
    ]);
    expect(recallBotCreateCalls()).toHaveLength(0);
  });

  it.each([
    [
      'was not recorded and has no bot',
      { status: 'NOT_RECORDED', externalBotId: null },
    ],
    ['failed', { status: 'FAILED', externalBotId: 'recall-bot-current' }],
  ])(
    'keeps a bot booked under a pre-canonical key while the new-key recording %s',
    async (_label, currentCallRecordingState) => {
      const callRecordingId = computeCallRecordingIdForMeeting(
        `link:zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
      );
      const legacyCallRecordingId = computeCallRecordingIdForMeeting(
        `link:us02web.zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
      );
      const client = buildFakeCoreApiClient({
        calendarEvents: [
          buildCalendarEvent({
            conferenceLink: { primaryLinkUrl: 'https://zoom.us/j/123456789' },
          }),
          buildCalendarEvent({
            id: 'calendar-event-2',
            iCalUid: 'calendar-event-uid-from-other-channel',
            conferenceLink: {
              primaryLinkUrl: 'https://us02web.zoom.us/j/123456789',
            },
          }),
        ],
        callRecordings: [
          {
            ...buildScheduledLegacyCallRecording({ id: callRecordingId }),
            ...currentCallRecordingState,
          },
          buildScheduledLegacyCallRecording({
            id: legacyCallRecordingId,
            calendarEventId: 'calendar-event-2',
          }),
        ],
      });

      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: ['calendar-event-1', 'calendar-event-2'],
        now: NOW,
      });

      expect(recallBotDeleteCalls()).toHaveLength(0);
      expect(
        client.callRecordings.find(
          (callRecording) => callRecording.id === legacyCallRecordingId,
        ),
      ).toEqual(
        expect.objectContaining({
          recordingRequestStatus: 'REQUESTED',
          externalBotId: 'recall-bot-legacy',
        }),
      );
    },
  );

  it('books a bot for each Webex meeting that shared a pre-canonical key', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          conferenceLink: {
            primaryLinkUrl: 'https://acme.webex.com/acme/j.php?MTID=m111',
          },
        }),
        buildCalendarEvent({
          id: 'calendar-event-2',
          title: 'Partner Sync',
          iCalUid: 'partner-sync-uid',
          conferenceLink: {
            primaryLinkUrl: 'https://acme.webex.com/acme/j.php?MTID=m222',
          },
        }),
      ],
      callRecordings: [
        buildScheduledLegacyCallRecording({
          id: computeCallRecordingIdForMeeting(
            `link:acme.webex.com/acme/j.php:${FUTURE_STARTS_AT}`,
          ),
        }),
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1', 'calendar-event-2'],
      now: NOW,
    });

    expect(result).toHaveLength(2);
    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'CREATED',
          callRecordingId: computeCallRecordingIdForMeeting(
            `link:acme.webex.com/acme/j.php?mtid=m111:${FUTURE_STARTS_AT}`,
          ),
        }),
        expect.objectContaining({
          action: 'CREATED',
          callRecordingId: computeCallRecordingIdForMeeting(
            `link:acme.webex.com/acme/j.php?mtid=m222:${FUTURE_STARTS_AT}`,
          ),
        }),
      ]),
    );
    expect(recallBotDeleteCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-legacy/`,
    ]);
    expect(
      recallBotCreateCalls().map(
        ([, requestInit]) => JSON.parse(requestInit.body ?? '').meeting_url,
      ),
    ).toEqual(
      expect.arrayContaining([
        'https://acme.webex.com/acme/j.php?MTID=m111',
        'https://acme.webex.com/acme/j.php?MTID=m222',
      ]),
    );
  });

  it('books a fresh bot when a meeting booked under a pre-canonical key moves', async () => {
    const NEW_STARTS_AT = '2026-01-01T17:00:00.000Z';
    const legacyCallRecordingId = computeCallRecordingIdForMeeting(
      `link:us02web.zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
    );
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          startsAt: NEW_STARTS_AT,
          endsAt: '2026-01-01T18:00:00.000Z',
          conferenceLink: {
            primaryLinkUrl: 'https://us02web.zoom.us/j/123456789',
          },
        }),
      ],
      callRecordings: [
        {
          id: legacyCallRecordingId,
          title: 'Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-legacy',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      removedOccurrences: [
        {
          calendarEventId: 'calendar-event-1',
          realMeetingKey: `link:zoom.us/j/123456789:${FUTURE_STARTS_AT}`,
          startsAt: FUTURE_STARTS_AT,
        },
      ],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CANCELED',
        callRecordingId: legacyCallRecordingId,
      }),
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: computeCallRecordingIdForMeeting(
          `link:zoom.us/j/123456789:${NEW_STARTS_AT}`,
        ),
      }),
    ]);
    expect(recallBotDeleteCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-legacy/`,
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
  });

  it('does not create a duplicate when a non-policy-managed open recording already exists', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
      callRecordings: [
        {
          id: 'call-recording-1',
          title: 'Manual Recording',
          status: 'SCHEDULED',
          recordingRequestStatus: null,
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'SKIPPED',
        callRecordingId: 'call-recording-1',
      }),
    ]);
    expect(client.callRecordings).toHaveLength(1);
    expect(client.mutations).toEqual([]);
    expect(recallBotCreateCalls()).toHaveLength(0);
  });

  it('cancels the scheduled request when the calendar event is deleted', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [],
      callRecordings: [
        {
          id: 'call-recording-1',
          title: 'Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: [],
      removedOccurrences: [
        {
          calendarEventId: 'calendar-event-1',
          realMeetingKey: `link:meet.google.com/customer-sync:${FUTURE_STARTS_AT}`,
          startsAt: FUTURE_STARTS_AT,
        },
      ],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CANCELED',
        callRecordingId: 'call-recording-1',
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: 'call-recording-1',
        recordingRequestStatus: 'CANCELED',
        externalBotId: null,
      }),
    ]);
    expect(recallBotDeleteCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-1/`,
    ]);
  });

  it('cancels the old occurrence and creates a fresh recording when the meeting moves to a new time', async () => {
    const NEW_STARTS_AT = '2026-01-01T17:00:00.000Z';
    const NEW_RECALL_BOT_JOIN_AT = '2026-01-01T16:59:00.000Z';
    const NEW_ENDS_AT = '2026-01-01T18:00:00.000Z';
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          startsAt: NEW_STARTS_AT,
          endsAt: NEW_ENDS_AT,
        }),
      ],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(),
          title: 'Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-old',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      removedOccurrences: [
        {
          calendarEventId: 'calendar-event-1',
          realMeetingKey: `link:meet.google.com/customer-sync:${FUTURE_STARTS_AT}`,
          startsAt: FUTURE_STARTS_AT,
        },
      ],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CANCELED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: buildCustomerSyncCallRecordingId(NEW_STARTS_AT),
      }),
    ]);
    expect(recallBotDeleteCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-old/`,
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
    expect(JSON.parse(recallBotCreateCalls()[0][1].body ?? '')).toEqual(
      expect.objectContaining({ join_at: NEW_RECALL_BOT_JOIN_AT }),
    );
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: buildCustomerSyncCallRecordingId(),
        recordingRequestStatus: 'CANCELED',
        externalBotId: null,
      }),
      expect.objectContaining({
        id: buildCustomerSyncCallRecordingId(NEW_STARTS_AT),
        recordingRequestStatus: 'REQUESTED',
        externalBotId: 'recall-bot-1',
      }),
    ]);
  });

  it('does not send a second bot when a live meeting is moved to an earlier start', async () => {
    const LIVE_STARTS_AT = '2026-01-01T11:45:00.000Z';
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          startsAt: '2026-01-01T11:30:00.000Z',
          endsAt: '2026-01-01T13:00:00.000Z',
        }),
      ],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(LIVE_STARTS_AT),
          title: 'Customer Sync',
          status: 'RECORDING',
          recordingRequestStatus: 'REQUESTED',
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-live',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      removedOccurrences: [
        {
          calendarEventId: 'calendar-event-1',
          realMeetingKey: `link:meet.google.com/customer-sync:${LIVE_STARTS_AT}`,
          startsAt: LIVE_STARTS_AT,
        },
      ],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({ action: 'SKIPPED' }),
      expect.objectContaining({
        action: 'SKIPPED',
        callRecordingId: buildCustomerSyncCallRecordingId(LIVE_STARTS_AT),
      }),
    ]);
    expect(recallBotCreateCalls()).toEqual([]);
    expect(recallBotDeleteCalls()).toEqual([]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: buildCustomerSyncCallRecordingId(LIVE_STARTS_AT),
        status: 'RECORDING',
        externalBotId: 'recall-bot-live',
      }),
    ]);
  });

  it('books a bot for the new start when a live meeting is moved to a later start', async () => {
    const LIVE_STARTS_AT = '2026-01-01T11:45:00.000Z';
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(LIVE_STARTS_AT),
          title: 'Customer Sync',
          status: 'RECORDING',
          recordingRequestStatus: 'REQUESTED',
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-live',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      removedOccurrences: [
        {
          calendarEventId: 'calendar-event-1',
          realMeetingKey: `link:meet.google.com/customer-sync:${LIVE_STARTS_AT}`,
          startsAt: LIVE_STARTS_AT,
        },
      ],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({ action: 'SKIPPED' }),
      expect.objectContaining({
        action: 'CREATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(recallBotCreateCalls()).toHaveLength(1);
    expect(JSON.parse(recallBotCreateCalls()[0][1].body ?? '')).toEqual(
      expect.objectContaining({ join_at: FUTURE_RECALL_BOT_JOIN_AT }),
    );
    expect(recallBotDeleteCalls()).toEqual([]);
  });

  it('reconciles the remaining meetings when one meeting fails', async () => {
    // The cancel intent persists, then clearing the canceled bot id blows up mid-meeting.
    class CancelCleanupFailureFakeCoreApiClient extends FakeCoreApiClient {
      override async mutation(mutation: any): Promise<any> {
        if (
          mutation.updateCallRecordings !== undefined &&
          mutation.updateCallRecordings.__args.data.externalBotId === null
        ) {
          throw new Error('recall exploded');
        }

        return super.mutation(mutation);
      }
    }

    const client = new CancelCleanupFailureFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          callRecorderPreference: 'OFF',
        }),
        buildCalendarEvent({
          id: 'calendar-event-2',
          iCalUid: 'other-meeting-uid',
          conferenceLink: {
            primaryLinkUrl: 'https://meet.google.com/other-sync',
          },
        }),
      ],
      callRecordings: [
        {
          id: 'call-recording-1',
          title: 'Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1', 'calendar-event-2'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'FAILED',
        realMeetingKey: `link:meet.google.com/customer-sync:${FUTURE_STARTS_AT}`,
        errorMessage: 'recall exploded',
      }),
      expect.objectContaining({ action: 'CREATED' }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: 'call-recording-1',
        recordingRequestStatus: 'CANCELED',
        externalBotId: 'recall-bot-1',
      }),
      expect.objectContaining({
        calendarEventId: 'calendar-event-2',
        status: 'SCHEDULED',
      }),
    ]);
  });

  it('cancels the scheduled request when the conference link is removed', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [
        buildCalendarEvent({
          conferenceLink: null,
        }),
      ],
      callRecordings: [
        {
          id: 'call-recording-1',
          title: 'Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-1',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'CANCELED',
        callRecordingId: 'call-recording-1',
      }),
    ]);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: 'call-recording-1',
        recordingRequestStatus: 'CANCELED',
        externalBotId: null,
      }),
    ]);
  });

  it('clears the stale bot id for recovery to re-create when the existing Recall bot no longer exists', async () => {
    fetchMock.mockImplementation(
      async (requestUrl: string, requestInit: RequestInit) => {
        if (requestInit.method === 'PATCH') {
          return new Response(JSON.stringify({ detail: 'Not found.' }), {
            status: 404,
          });
        }

        throw new Error(`Unhandled fetch: ${requestInit.method} ${requestUrl}`);
      },
    );

    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
      callRecordings: [
        {
          id: buildCustomerSyncCallRecordingId(),
          title: 'Customer Sync',
          status: 'SCHEDULED',
          recordingRequestStatus: 'REQUESTED',
          startedAt: FUTURE_STARTS_AT,
          endedAt: FUTURE_ENDS_AT,
          calendarEventId: 'calendar-event-1',
          externalBotId: 'recall-bot-stale',
        },
      ],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'UPDATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(recallBotUpdateCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/recall-bot-stale/`,
    ]);
    // The event path no longer re-creates the bot; the stale id is cleared and the cron schedules a bot for the pending row.
    expect(recallBotCreateCalls()).toHaveLength(0);
    expect(client.callRecordings).toEqual([
      expect.objectContaining({
        id: buildCustomerSyncCallRecordingId(),
        externalBotId: null,
      }),
    ]);
  });

  it('adopts the concurrently created recording when it loses the deterministic-id insert race', async () => {
    class InsertRaceFakeCoreApiClient extends FakeCoreApiClient {
      override async mutation(mutation: any): Promise<any> {
        if (mutation.createCallRecording !== undefined) {
          const concurrentlyInsertedId =
            mutation.createCallRecording.__args.data.id;

          if (
            !this.callRecordings.some(
              (candidate) => candidate.id === concurrentlyInsertedId,
            )
          ) {
            this.callRecordings.push({
              id: concurrentlyInsertedId,
              status: 'SCHEDULED',
              recordingRequestStatus: 'REQUESTED',
              calendarEventId: 'calendar-event-1',
              externalBotId: 'sibling-bot',
            });
          }
        }

        return super.mutation(mutation);
      }
    }

    const client = new InsertRaceFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'UPDATED',
        callRecordingId: buildCustomerSyncCallRecordingId(),
      }),
    ]);
    expect(client.callRecordings).toHaveLength(1);
    expect(recallBotCreateCalls()).toHaveLength(0);
    expect(recallBotUpdateCalls().map(([requestUrl]) => requestUrl)).toEqual([
      `${RECALL_API_BASE_URL}/bot/sibling-bot/`,
    ]);
  });

  it('fails the meeting when the create conflicts without a readable recording', async () => {
    class TombstoneFakeCoreApiClient extends FakeCoreApiClient {
      override async mutation(mutation: any): Promise<any> {
        if (mutation.createCallRecording !== undefined) {
          throw new Error('Duplicate id on a soft-deleted record');
        }

        return super.mutation(mutation);
      }
    }

    const client = new TombstoneFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([
      expect.objectContaining({
        action: 'FAILED',
        errorMessage: 'Duplicate id on a soft-deleted record',
      }),
    ]);
    expect(recallBotCreateCalls()).toHaveLength(0);
  });

  it('schedules exactly one bot when concurrent reconciles race for the same meeting', async () => {
    const client = buildFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
    });

    await Promise.all(
      Array.from({ length: 4 }, () =>
        reconcileCallRecorderForCalendarEventIds({
          client,
          calendarEventIds: ['calendar-event-1'],
          now: NOW,
        }),
      ),
    );

    expect(client.callRecordings).toHaveLength(1);
    expect(recallBotCreateCalls()).toHaveLength(1);
    expect(client.callRecordings[0].externalBotId).toBe('recall-bot-1');
  });

  it('does not schedule a bot when the recording is canceled between decide and schedule', async () => {
    class CancelRaceFakeCoreApiClient extends FakeCoreApiClient {
      override async query(query: any): Promise<any> {
        if (query.callRecordings?.__args.filter.id?.in !== undefined) {
          const callRecording = this.callRecordings.find((candidate) =>
            query.callRecordings.__args.filter.id.in.includes(candidate.id),
          );

          if (callRecording !== undefined) {
            callRecording.recordingRequestStatus = 'CANCELED';
          }
        }

        return super.query(query);
      }
    }

    const client = new CancelRaceFakeCoreApiClient({
      calendarEvents: [buildCalendarEvent()],
    });

    const result = await reconcileCallRecorderForCalendarEventIds({
      client,
      calendarEventIds: ['calendar-event-1'],
      now: NOW,
    });

    expect(result).toEqual([expect.objectContaining({ action: 'CREATED' })]);
    expect(recallBotCreateCalls()).toHaveLength(0);
  });
});
