import { isUndefined } from '@sniptt/guards';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CREATE_ONE_TASK_TOOL,
  FOLLOW_UP_EMAIL_ARGUMENTS,
  SEND_EMAIL_TOOL,
  TRANSCRIPT,
} from 'src/logic-functions/__tests__/follow-up-planner-fixtures';
import { postCallRecordingToInboxHandler } from 'src/logic-functions/post-call-recording-to-inbox';
import { sendCallRecordingInboxMessagesHandler } from 'src/logic-functions/send-call-recording-inbox-messages';

const queryMock = vi.hoisted(() => vi.fn());
const mutationMock = vi.hoisted(() => vi.fn());
const runAgentMock = vi.hoisted(() => vi.fn());
const metadataQueryMock = vi.hoisted(() => vi.fn());
const sendInboxMessageMock = vi.hoisted(() => vi.fn());
const inboxReferenceRecordMock = vi.hoisted(() => vi.fn());
const attachRecordToInboxThreadMock = vi.hoisted(() => vi.fn());
const enqueueJobsMock = vi.hoisted(() =>
  vi.fn<(input: { payloads: object[] }) => Promise<object>>(),
);

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    constructor(private readonly options: unknown) {}

    query = (query: object) => queryMock(query, this.options);
    mutation = mutationMock;
  },
}));

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class {
    constructor(private readonly options: unknown) {}

    query = (query: object) => metadataQueryMock(query, this.options);
  },
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  sendInboxMessage: sendInboxMessageMock,
  inboxReferenceRecord: inboxReferenceRecordMock,
  attachRecordToInboxThread: attachRecordToInboxThreadMock,
  enqueueJobs: enqueueJobsMock,
  runAgent: runAgentMock,
}));

const SUMMARY = '## Gist\nGood call.';
const UNAVAILABLE_SUMMARY = '## Summary unavailable\n\nOnly greetings.';
const MEMBER_CANNOT_RECEIVE_ERROR = {
  errors: [{ extensions: { code: 'NOT_FOUND' } }],
};

const CALL_RECORDING = {
  id: 'call-recording-1',
  calendarEventId: 'calendar-event-1',
  summary: { markdown: SUMMARY },
  transcript: TRANSCRIPT,
  createdBy: { source: 'APPLICATION', name: 'Call Recorder' },
};

const SEND_PRICING_ACTION = {
  owner: 'a1',
  tool: 'send_email',
  arguments: FOLLOW_UP_EMAIL_ARGUMENTS,
  summary: 'Send the pricing to Ana',
};

const SEND_PRICING_PROPOSAL = {
  toolName: 'propose_tool_call',
  input: {
    toolName: 'send_email',
    arguments: FOLLOW_UP_EMAIL_ARGUMENTS,
    summary: 'Send the pricing to Ana',
  },
};

const buildPlannerResult = (actions: object[]) => ({
  success: true,
  result: { response: JSON.stringify({ actions }) },
});

type HandlerEvent = Parameters<typeof postCallRecordingToInboxHandler>[0];

const postToInbox = async (event: HandlerEvent): Promise<object> => {
  const triggerResult = await postCallRecordingToInboxHandler(event);
  const enqueuedPayloads = enqueueJobsMock.mock.calls.flatMap(
    ([{ payloads }]) => payloads,
  );

  enqueueJobsMock.mockClear();

  if (enqueuedPayloads.length === 0) {
    return triggerResult;
  }

  return sendCallRecordingInboxMessagesHandler(enqueuedPayloads[0]);
};

const buildSummaryUpdateEvent = ({
  before = null,
  after = SUMMARY,
}: {
  before?: string | null;
  after?: string | null;
} = {}): HandlerEvent => ({
  name: 'callRecording.updated',
  recordId: 'call-recording-1',
  properties: {
    updatedFields: ['summary'],
    diff: {
      summary: { before: { markdown: before }, after: { markdown: after } },
    },
  },
});

const MEETING_CARD_INPUT = {
  callRecordingId: 'call-recording-1',
  calendarEventId: 'calendar-event-1',
  startsAt: '2026-11-27T10:00:00.000Z',
  endsAt: '2026-11-27T10:45:00.000Z',
};

const buildMeetingCardMessage = (workspaceMemberId: string) => ({
  workspaceMemberIds: [workspaceMemberId],
  threadKey: `call-recording-recap-call-recording-1-${workspaceMemberId}`,
  idempotencyKey: `call-recording-meeting-card-call-recording-1-${workspaceMemberId}`,
  title: 'Call recap: Weekly sync',
  text: 'Your call on Nov 27, 2026, 10:00 AM UTC was recorded.',
  toolCalls: [
    {
      logicFunctionUniversalIdentifier: '8313058f-27fe-4281-b5a4-f5ee3cc54955',
      input: MEETING_CARD_INPUT,
      output: MEETING_CARD_INPUT,
    },
  ],
});

const buildCalendarChannelId = (workspaceMemberId: string): string =>
  `calendar-channel-of-${workspaceMemberId}`;

const buildUserWorkspaceId = (workspaceMemberId: string): string =>
  `user-workspace-of-${workspaceMemberId}`;

const seed = ({
  isInboxEnabled = true,
  callRecording = CALL_RECORDING,
  calendarOwnerWorkspaceMemberIds = ['member-1', 'member-2'],
  attendeeWorkspaceMemberIds = [],
  recapsValueByWorkspaceMemberId = {},
  calendarEventTitle = 'Weekly sync',
  calendarEventTargets = [],
}: {
  isInboxEnabled?: boolean;
  callRecording?: object;
  calendarOwnerWorkspaceMemberIds?: string[];
  attendeeWorkspaceMemberIds?: string[];
  recapsValueByWorkspaceMemberId?: Record<string, string>;
  calendarEventTitle?: string;
  calendarEventTargets?: object[];
} = {}) => {
  const workspaceMemberIds = [
    ...new Set([
      ...calendarOwnerWorkspaceMemberIds,
      ...attendeeWorkspaceMemberIds,
    ]),
  ];
  const calendarEvent = {
    id: 'calendar-event-1',
    title: calendarEventTitle,
    startsAt: '2026-11-27T10:00:00.000Z',
    endsAt: '2026-11-27T10:45:00.000Z',
    calendarChannelEventAssociations: {
      edges: calendarOwnerWorkspaceMemberIds.map((workspaceMemberId) => ({
        node: { calendarChannelId: buildCalendarChannelId(workspaceMemberId) },
      })),
    },
    calendarEventParticipants: {
      totalCount: attendeeWorkspaceMemberIds.length,
      edges: attendeeWorkspaceMemberIds.map((workspaceMemberId) => ({
        node: { handle: `${workspaceMemberId}@acme.com`, workspaceMemberId },
      })),
    },
  };

  queryMock.mockImplementation(async (query: object) => {
    if ('callRecordings' in query) {
      return { callRecordings: { edges: [{ node: callRecording }] } };
    }

    if ('calendarEventTargets' in query) {
      return {
        calendarEventTargets: {
          pageInfo: { hasNextPage: false, endCursor: null },
          edges: calendarEventTargets.map((node) => ({ node })),
        },
      };
    }

    if ('calendarEventParticipants' in query) {
      return {
        calendarEventParticipants: {
          pageInfo: { hasNextPage: false, endCursor: null },
          edges: [
            {
              node: {
                handle: 'alex@acme.com',
                displayName: 'Alex Kim',
                isOrganizer: true,
                workspaceMemberId: 'member-1',
              },
            },
            {
              node: {
                handle: 'ana@customer.com',
                displayName: 'Ana Ruiz',
                isOrganizer: false,
              },
            },
          ],
        },
      };
    }

    return {
      calendarEvents: {
        pageInfo: { hasNextPage: false, endCursor: null },
        edges: [{ node: calendarEvent }],
      },
    };
  });
  metadataQueryMock.mockImplementation(
    async (query: {
      getToolInputSchema?: { __args: { toolName: string } };
    }) => {
      if ('currentWorkspace' in query) {
        return {
          currentWorkspace: {
            featureFlags: [
              { key: 'IS_AI_CHAT_INBOX_ENABLED', value: isInboxEnabled },
              { key: 'IS_MCP_SERVERS_ENABLED', value: true },
            ],
          },
        };
      }

      if ('getToolIndex' in query) {
        return {
          getToolIndex: [
            {
              name: SEND_EMAIL_TOOL.name,
              description: SEND_EMAIL_TOOL.description,
              category: 'ACTION',
              objectName: null,
            },
            {
              name: CREATE_ONE_TASK_TOOL.name,
              description: CREATE_ONE_TASK_TOOL.description,
              category: 'DATABASE_CRUD',
              objectName: 'task',
            },
          ],
        };
      }

      if ('objects' in query) {
        return { objects: { edges: [] } };
      }

      if (isDefined(query.getToolInputSchema)) {
        const { toolName } = query.getToolInputSchema.__args;

        return {
          getToolInputSchema: [SEND_EMAIL_TOOL, CREATE_ONE_TASK_TOOL].find(
            ({ name }) => name === toolName,
          )?.inputSchema,
        };
      }

      if ('calendarChannels' in query) {
        return {
          calendarChannels: calendarOwnerWorkspaceMemberIds.map(
            (workspaceMemberId) => ({
              id: buildCalendarChannelId(workspaceMemberId),
              handle: `${workspaceMemberId}@gmail.com`,
              connectedAccount: {
                userWorkspaceId: buildUserWorkspaceId(workspaceMemberId),
              },
            }),
          ),
        };
      }

      return {
        myUserApplicationVariables: workspaceMemberIds.map(
          (workspaceMemberId) => ({
            userWorkspaceId: buildUserWorkspaceId(workspaceMemberId),
            workspaceMemberId,
            variables: isUndefined(
              recapsValueByWorkspaceMemberId[workspaceMemberId],
            )
              ? []
              : [
                  {
                    key: 'CALL_RECORDER_MEMBER_INBOX_RECAPS_ENABLED',
                    value: recapsValueByWorkspaceMemberId[workspaceMemberId],
                  },
                ],
          }),
        ),
      };
    },
  );
};

describe('post-call-recording-to-inbox logic function', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-27T12:00:00.000Z'));
    seed();
    inboxReferenceRecordMock.mockResolvedValue('[[record:call-recording-1]]');
    sendInboxMessageMock.mockImplementation(
      async ({ threadKey }: { threadKey: string }) => ({
        threadId: `thread-${threadKey}`,
      }),
    );
    attachRecordToInboxThreadMock.mockResolvedValue(undefined);
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
    mutationMock.mockResolvedValue({
      updateCallRecording: { id: 'call-recording-1' },
    });
    runAgentMock.mockResolvedValue(buildPlannerResult([]));
    vi.stubEnv('CALL_RECORDER_FOLLOW_UP_ACTIONS_ENABLED', 'true');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('sends each member who has the meeting on their calendar their own conversation', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-2', 'member-1', 'member-2'],
    });

    expect(await postToInbox(buildSummaryUpdateEvent())).toEqual({
      callRecordingId: 'call-recording-1',
      outcome: 'sent',
      workspaceMemberCount: 2,
      recapWorkspaceMemberCount: 0,
      skippedWorkspaceMemberCount: 0,
      failedRecordLinkCount: 0,
    });
    expect(sendInboxMessageMock.mock.calls).toEqual([
      [
        expect.objectContaining({
          workspaceMemberIds: ['member-1'],
          threadKey: 'call-recording-ready-member-1',
          idempotencyKey: 'call-recording-ready-member-1',
          text: expect.stringContaining('[[record:call-recording-1]]'),
        }),
      ],
      [
        expect.objectContaining({
          workspaceMemberIds: ['member-2'],
          threadKey: 'call-recording-ready-member-2',
          idempotencyKey: 'call-recording-ready-member-2',
        }),
      ],
    ]);
  });

  it('sends nothing to a member who attends without the meeting on a calendar of theirs', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      attendeeWorkspaceMemberIds: ['member-1', 'member-2'],
    });

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      outcome: 'sent',
      workspaceMemberCount: 1,
    });
    expect(sendInboxMessageMock).toHaveBeenCalledTimes(1);
    expect(sendInboxMessageMock).toHaveBeenCalledWith(
      expect.objectContaining({ workspaceMemberIds: ['member-1'] }),
    );
  });

  it('sends to the owner of the calendar even when they are not an attendee by email', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      attendeeWorkspaceMemberIds: ['member-2'],
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(sendInboxMessageMock.mock.calls).toEqual([
      [expect.objectContaining({ workspaceMemberIds: ['member-1'] })],
    ]);
  });

  it('sends the members who asked for recaps their own conversation per call', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1', 'member-2', 'member-3'],
      recapsValueByWorkspaceMemberId: {
        'member-1': 'true',
        'member-3': 'true',
      },
    });

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      workspaceMemberCount: 3,
      recapWorkspaceMemberCount: 2,
    });

    const recap = { title: 'Call recap: Weekly sync', text: 'Good call.' };

    expect(sendInboxMessageMock.mock.calls).toEqual([
      [
        expect.objectContaining({
          workspaceMemberIds: ['member-2'],
          threadKey: 'call-recording-ready-member-2',
        }),
      ],
      [buildMeetingCardMessage('member-1')],
      [
        {
          ...recap,
          workspaceMemberIds: ['member-1'],
          threadKey: 'call-recording-recap-call-recording-1-member-1',
          idempotencyKey: 'call-recording-recap-call-recording-1-member-1',
        },
      ],
      [buildMeetingCardMessage('member-3')],
      [
        {
          ...recap,
          workspaceMemberIds: ['member-3'],
          threadKey: 'call-recording-recap-call-recording-1-member-3',
          idempotencyKey: 'call-recording-recap-call-recording-1-member-3',
        },
      ],
    ]);
  });

  it('sends no recap to a member who asked for recaps but does not have the meeting on a calendar of theirs', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      attendeeWorkspaceMemberIds: ['member-2'],
      recapsValueByWorkspaceMemberId: { 'member-2': 'true' },
    });

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      workspaceMemberCount: 1,
      recapWorkspaceMemberCount: 0,
    });
    expect(sendInboxMessageMock.mock.calls).toEqual([
      [expect.objectContaining({ workspaceMemberIds: ['member-1'] })],
    ]);
  });

  it('treats recaps switched off or never set as off', async () => {
    seed({ recapsValueByWorkspaceMemberId: { 'member-1': 'false' } });

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      workspaceMemberCount: 2,
      recapWorkspaceMemberCount: 0,
    });
    expect(sendInboxMessageMock).toHaveBeenCalledTimes(2);
    expect(sendInboxMessageMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Your call recording is ready' }),
    );
  });

  it('lists the action items in the recap and proposes their tasks and a follow-up email', async () => {
    seed({
      callRecording: {
        ...CALL_RECORDING,
        summary: {
          markdown:
            '## Gist\nGood call.\n\n## Action Items\n**Alex**\n- Send the pricing deck\n\n## Notes\n**Intro** — 0:00',
        },
      },
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(sendInboxMessageMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        text: 'Good call.\n\n**Action items**\n\n**Alex**\n- Send the pricing deck',
        toolCalls: [
          {
            toolName: 'propose_tool_call',
            input: expect.objectContaining({
              toolName: 'create_one_task',
              arguments: {
                title: 'Alex: Send the pricing deck',
                assigneeId: 'member-1',
              },
            }),
          },
          {
            toolName: 'propose_tool_call',
            input: expect.objectContaining({
              toolName: 'send_email',
              arguments: expect.objectContaining({
                recipients: { to: 'ana@customer.com' },
              }),
            }),
          },
        ],
      }),
    );
  });

  it('ends the recap on the actions planned for the member and saves the plan', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });
    runAgentMock.mockResolvedValue(buildPlannerResult([SEND_PRICING_ACTION]));

    await postToInbox(buildSummaryUpdateEvent());

    expect(sendInboxMessageMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        text: 'Good call.',
        toolCalls: [SEND_PRICING_PROPOSAL],
      }),
    );
    expect(mutationMock).toHaveBeenCalledWith({
      updateCallRecording: expect.objectContaining({
        __args: {
          id: 'call-recording-1',
          data: {
            followUpPlan: {
              status: 'PLANNED',
              proposalsByWorkspaceMemberId: {
                'member-1': [SEND_PRICING_PROPOSAL.input],
              },
              droppedActionCount: 0,
            },
          },
        },
      }),
    });
  });

  it("plans with the app's tools, whoever saved the summary", async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(metadataQueryMock).toHaveBeenCalledWith(
      expect.objectContaining({ getToolIndex: expect.anything() }),
      expect.objectContaining({ runAs: 'application' }),
    );
    expect(queryMock).toHaveBeenCalledWith(
      expect.objectContaining({ calendarEventParticipants: expect.anything() }),
      expect.objectContaining({ runAs: 'application' }),
    );
    expect(
      queryMock.mock.calls.find(([query]) => 'callRecordings' in query)?.[1],
    ).toEqual(expect.objectContaining({ runAs: 'application' }));
    expect(runAgentMock).toHaveBeenCalledTimes(1);
  });

  it('proposes the plan saved on the recording without planning again', async () => {
    seed({
      callRecording: {
        ...CALL_RECORDING,
        followUpPlan: {
          status: 'PLANNED',
          proposalsByWorkspaceMemberId: {
            'member-1': [SEND_PRICING_PROPOSAL.input],
          },
          droppedActionCount: 0,
        },
      },
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(runAgentMock).not.toHaveBeenCalled();
    expect(mutationMock).not.toHaveBeenCalled();
    expect(sendInboxMessageMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ toolCalls: [SEND_PRICING_PROPOSAL] }),
    );
  });

  it('proposes the tasks and the email from the summary when planning fails', async () => {
    seed({
      callRecording: {
        ...CALL_RECORDING,
        summary: {
          markdown:
            '## Gist\nGood call.\n\n## Action Items\n- Send the pricing',
        },
      },
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });
    runAgentMock.mockRejectedValue(new Error('agent unavailable'));

    await postToInbox(buildSummaryUpdateEvent());

    expect(
      sendInboxMessageMock.mock.lastCall?.[0].toolCalls.map(
        ({ input }: { input: { toolName: string } }) => input.toolName,
      ),
    ).toEqual(['create_one_task', 'send_email']);
    expect(mutationMock).not.toHaveBeenCalled();
  });

  it('proposes the tasks and the email from the summary while follow-up actions are off', async () => {
    vi.stubEnv('CALL_RECORDER_FOLLOW_UP_ACTIONS_ENABLED', 'false');
    seed({
      callRecording: {
        ...CALL_RECORDING,
        summary: {
          markdown:
            '## Gist\nGood call.\n\n## Action Items\n- Send the pricing',
        },
      },
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(runAgentMock).not.toHaveBeenCalled();
    expect(
      sendInboxMessageMock.mock.lastCall?.[0].toolCalls.map(
        ({ input }: { input: { toolName: string } }) => input.toolName,
      ),
    ).toEqual(['create_one_task', 'send_email']);
  });

  it('plans nothing while follow-up actions are off for the workspace', async () => {
    vi.stubEnv('CALL_RECORDER_FOLLOW_UP_ACTIONS_ENABLED', 'false');
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(runAgentMock).not.toHaveBeenCalled();
    expect(sendInboxMessageMock).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ toolCalls: expect.anything() }),
    );
  });

  it('plans nothing when no member gets a recap', async () => {
    seed({ calendarOwnerWorkspaceMemberIds: ['member-1'] });

    await postToInbox(buildSummaryUpdateEvent());

    expect(runAgentMock).not.toHaveBeenCalled();
  });

  it('sends the action items alone when the summary has no gist', async () => {
    seed({
      callRecording: {
        ...CALL_RECORDING,
        summary: {
          markdown: '## Action Items\n**Alex**\n- Send the pricing deck',
        },
      },
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(sendInboxMessageMock).toHaveBeenCalledWith(
      expect.objectContaining({
        text: '**Action items**\n\n**Alex**\n- Send the pricing deck',
      }),
    );
  });

  it('does not show a meeting title that is not shared', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
      calendarEventTitle: 'FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED',
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(sendInboxMessageMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Call recap' }),
    );
  });

  it('sends the meeting card alone when the summary has no gist and no action items', async () => {
    seed({
      callRecording: {
        ...CALL_RECORDING,
        summary: { markdown: '## Overview\nA short sync.' },
      },
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(sendInboxMessageMock.mock.calls).toEqual([
      [buildMeetingCardMessage('member-1')],
    ]);
  });

  it('reads no link to the recording when every recipient gets a recap', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });

    await postToInbox(buildSummaryUpdateEvent());

    expect(inboxReferenceRecordMock).not.toHaveBeenCalled();
  });

  it('skips a member who cannot receive the meeting card, recap included', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });
    sendInboxMessageMock.mockRejectedValueOnce(MEMBER_CANNOT_RECEIVE_ERROR);

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      outcome: 'sent',
      skippedWorkspaceMemberCount: 1,
    });
    expect(sendInboxMessageMock).toHaveBeenCalledTimes(1);
  });

  it('holds back the recap when the meeting card fails, so a retry keeps them in order', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1', 'member-3'],
      recapsValueByWorkspaceMemberId: {
        'member-1': 'true',
        'member-3': 'true',
      },
    });
    sendInboxMessageMock.mockRejectedValueOnce(new Error('503'));

    await expect(postToInbox(buildSummaryUpdateEvent())).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(
      sendInboxMessageMock.mock.calls.map(([message]) => [
        message.workspaceMemberIds[0],
        message.idempotencyKey,
      ]),
    ).toEqual([
      ['member-1', 'call-recording-meeting-card-call-recording-1-member-1'],
      ['member-3', 'call-recording-meeting-card-call-recording-1-member-3'],
      ['member-3', 'call-recording-recap-call-recording-1-member-3'],
    ]);
  });

  it('sends when a summary replaces an unavailable one', async () => {
    await postToInbox(buildSummaryUpdateEvent({ before: UNAVAILABLE_SUMMARY }));

    expect(sendInboxMessageMock).toHaveBeenCalledTimes(2);
  });

  it('reads the stored summary when the event carries no diff', async () => {
    await postToInbox({
      name: 'callRecording.updated',
      recordId: 'call-recording-1',
      properties: { updatedFields: ['summary'] },
    });

    expect(sendInboxMessageMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    {
      case: 'another field changed',
      event: {
        ...buildSummaryUpdateEvent(),
        properties: { updatedFields: ['transcript'] },
      },
    },
    {
      case: 'the summary was edited',
      event: buildSummaryUpdateEvent({
        before: SUMMARY,
        after: '## Gist\nOk.',
      }),
    },
    {
      case: 'the new summary is unavailable',
      event: buildSummaryUpdateEvent({ after: UNAVAILABLE_SUMMARY }),
    },
    {
      case: 'the summary was cleared',
      event: buildSummaryUpdateEvent({ before: SUMMARY, after: null }),
    },
  ])('makes no request when $case', async ({ event }) => {
    expect(await postCallRecordingToInboxHandler(event)).toMatchObject({
      skipped: true,
    });
    expect(metadataQueryMock).not.toHaveBeenCalled();
    expect(queryMock).not.toHaveBeenCalled();
    expect(enqueueJobsMock).not.toHaveBeenCalled();
    expect(sendInboxMessageMock).not.toHaveBeenCalled();
  });

  it("links each recap to the meeting's people, companies and opportunities, once each", async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1', 'member-2'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
      calendarEventTargets: [
        { targetPersonId: 'person-1', targetCompanyId: null },
        { targetCompanyId: 'company-1' },
        { targetOpportunityId: 'opportunity-1' },
        { targetPersonId: 'person-1' },
      ],
    });

    await postToInbox(buildSummaryUpdateEvent());

    const recapThreadId =
      'thread-call-recording-recap-call-recording-1-member-1';

    expect(attachRecordToInboxThreadMock.mock.calls).toEqual([
      [
        {
          threadId: recapThreadId,
          objectNameSingular: 'person',
          recordId: 'person-1',
        },
      ],
      [
        {
          threadId: recapThreadId,
          objectNameSingular: 'company',
          recordId: 'company-1',
        },
      ],
      [
        {
          threadId: recapThreadId,
          objectNameSingular: 'opportunity',
          recordId: 'opportunity-1',
        },
      ],
    ]);
  });

  it('still reports the recaps as sent when a record link fails', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
      calendarEventTargets: [{ targetCompanyId: 'company-1' }],
    });
    attachRecordToInboxThreadMock.mockRejectedValueOnce(new Error('503'));

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      outcome: 'sent',
      failedRecordLinkCount: 1,
    });
  });

  it('leaves the sends to a queued job, so they never run as the member who saved the summary', async () => {
    expect(
      await postCallRecordingToInboxHandler(buildSummaryUpdateEvent()),
    ).toEqual({ callRecordingId: 'call-recording-1', outcome: 'enqueued' });
    expect(enqueueJobsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        logicFunctionUniversalIdentifier:
          'd17be09c-d122-4889-86a2-13c60a50b8c0',
        payloads: [{ callRecordingId: 'call-recording-1' }],
      }),
    );
    expect(queryMock).not.toHaveBeenCalled();
    expect(sendInboxMessageMock).not.toHaveBeenCalled();
  });

  it('reads the recording and the Inbox flag with the app access in the job', async () => {
    await postToInbox(buildSummaryUpdateEvent());

    expect(queryMock).toHaveBeenCalledWith(
      expect.objectContaining({ callRecordings: expect.anything() }),
      expect.objectContaining({ runAs: 'application' }),
    );
    expect(metadataQueryMock).toHaveBeenCalledWith(
      expect.objectContaining({ currentWorkspace: expect.anything() }),
      expect.objectContaining({ runAs: 'application' }),
    );
  });

  it('sends nothing for a meeting that ended more than a day ago', async () => {
    vi.setSystemTime(new Date('2026-11-28T11:00:00.000Z'));

    expect(await postToInbox(buildSummaryUpdateEvent())).toEqual({
      callRecordingId: 'call-recording-1',
      outcome: 'meeting-too-old',
    });
    expect(sendInboxMessageMock).not.toHaveBeenCalled();
  });

  it('still sends for a meeting that ended less than a day ago', async () => {
    vi.setSystemTime(new Date('2026-11-28T10:30:00.000Z'));

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      outcome: 'sent',
    });
  });

  it('sends nothing while Inbox is off', async () => {
    seed({ isInboxEnabled: false });

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      outcome: 'inbox-disabled',
    });
    expect(queryMock).not.toHaveBeenCalled();
    expect(sendInboxMessageMock).not.toHaveBeenCalled();
  });

  it.each([
    {
      outcome: 'not-app-recording',
      meeting: {
        callRecording: {
          ...CALL_RECORDING,
          createdBy: { source: 'MANUAL', name: 'Ada' },
        },
      },
    },
    {
      outcome: 'no-summary',
      meeting: {
        callRecording: { ...CALL_RECORDING, summary: { markdown: null } },
      },
    },
    {
      outcome: 'no-workspace-members',
      meeting: { calendarOwnerWorkspaceMemberIds: [] },
    },
  ])(
    'sends nothing when the outcome is $outcome',
    async ({ outcome, meeting }) => {
      seed(meeting);

      expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
        outcome,
      });
      expect(sendInboxMessageMock).not.toHaveBeenCalled();
    },
  );

  it('skips a member who cannot receive it and sends to the others', async () => {
    sendInboxMessageMock.mockRejectedValueOnce(MEMBER_CANNOT_RECEIVE_ERROR);

    expect(await postToInbox(buildSummaryUpdateEvent())).toMatchObject({
      outcome: 'sent',
      workspaceMemberCount: 2,
      skippedWorkspaceMemberCount: 1,
    });
    expect(sendInboxMessageMock).toHaveBeenCalledTimes(2);
  });

  it('still sends the recaps when the recording link cannot be built, then asks for a retry', async () => {
    seed({
      calendarOwnerWorkspaceMemberIds: ['member-1', 'member-2'],
      recapsValueByWorkspaceMemberId: { 'member-1': 'true' },
    });
    inboxReferenceRecordMock.mockRejectedValue(new Error('reference failed'));

    await expect(postToInbox(buildSummaryUpdateEvent())).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(sendInboxMessageMock.mock.calls).toEqual([
      [buildMeetingCardMessage('member-1')],
      [expect.objectContaining({ workspaceMemberIds: ['member-1'] })],
    ]);
  });

  it('asks for a retry when a send fails, after trying every member', async () => {
    sendInboxMessageMock.mockRejectedValueOnce(new Error('503'));

    await expect(postToInbox(buildSummaryUpdateEvent())).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(sendInboxMessageMock).toHaveBeenCalledTimes(2);
  });
});
