import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FOLLOW_UP_PLANNING_TIMEOUT_MS } from 'src/logic-functions/constants/follow-up-planning-timeout-ms';
import {
  ALEX_WORKSPACE_MEMBER_ID,
  TRANSCRIPT,
} from 'src/logic-functions/__tests__/follow-up-planner-fixtures';
import { getCallRecordingFollowUpPlan } from 'src/logic-functions/flows/get-call-recording-follow-up-plan.util';
import { type CallRecordingFollowUpPlan } from 'src/logic-functions/types/call-recording-follow-up-plan.type';

const planCallRecordingFollowUpsMock = vi.hoisted(() => vi.fn());

vi.mock(
  'src/logic-functions/flows/plan-call-recording-follow-ups.util',
  () => ({
    planCallRecordingFollowUps: planCallRecordingFollowUpsMock,
  }),
);

const PLANNED: CallRecordingFollowUpPlan = {
  status: 'PLANNED',
  proposalsByWorkspaceMemberId: {
    [ALEX_WORKSPACE_MEMBER_ID]: [
      {
        toolName: 'send_email',
        arguments: { subject: 'Pricing' },
        summary: 'Send the pricing to Ana',
      },
    ],
  },
  droppedActionCount: 0,
};

const buildClient = () => ({
  query: vi.fn().mockImplementation(async (query: Record<string, unknown>) =>
    'callRecordings' in query
      ? {
          callRecordings: {
            edges: [
              { node: { id: 'call-recording-1', transcript: TRANSCRIPT } },
            ],
          },
        }
      : {
          calendarEventParticipants: {
            pageInfo: { hasNextPage: false, endCursor: null },
            edges: [
              {
                node: {
                  handle: 'alex@acme.com',
                  displayName: 'Alex Kim',
                  isOrganizer: true,
                  workspaceMemberId: ALEX_WORKSPACE_MEMBER_ID,
                },
              },
            ],
          },
        },
  ),
  mutation: vi.fn().mockResolvedValue({}),
});

const getPlan = ({
  client,
  savedFollowUpPlan,
}: {
  client: ReturnType<typeof buildClient>;
  savedFollowUpPlan?: unknown;
}) =>
  getCallRecordingFollowUpPlan({
    client,
    metadataClient: { query: vi.fn() },
    callRecordingId: 'call-recording-1',
    savedFollowUpPlan,
    summaryMarkdown: '## Gist\nAna wants the pricing.',
    calendarEvent: {
      id: 'calendar-event-1',
      title: 'Pricing call',
      startsAt: '2026-11-27T10:00:00.000Z',
    },
    recipientWorkspaceMemberIds: new Set([ALEX_WORKSPACE_MEMBER_ID]),
    isToolEnabled: () => true,
  });

describe('getCallRecordingFollowUpPlan', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    planCallRecordingFollowUpsMock.mockResolvedValue(PLANNED);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('plans from the transcript and the attendees, and saves the plan', async () => {
    const client = buildClient();

    expect(await getPlan({ client })).toEqual(PLANNED);
    expect(planCallRecordingFollowUpsMock).toHaveBeenCalledTimes(1);
    expect(planCallRecordingFollowUpsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Pricing call',
        attendees: [
          {
            name: 'Alex Kim',
            email: 'alex@acme.com',
            isOrganizer: true,
            personId: undefined,
            workspaceMemberId: ALEX_WORKSPACE_MEMBER_ID,
          },
        ],
        notesMarkdown: '## Gist\nAna wants the pricing.',
        transcript: TRANSCRIPT,
      }),
    );
    expect(client.mutation).toHaveBeenCalledWith({
      updateCallRecording: {
        __args: { id: 'call-recording-1', data: { followUpPlan: PLANNED } },
        id: true,
      },
    });
  });

  it('reuses the plan saved on the recording', async () => {
    const client = buildClient();

    expect(await getPlan({ client, savedFollowUpPlan: PLANNED })).toEqual(
      PLANNED,
    );
    expect(planCallRecordingFollowUpsMock).not.toHaveBeenCalled();
    expect(client.mutation).not.toHaveBeenCalled();
  });

  it('does not save a failed plan, so a retry plans again', async () => {
    const client = buildClient();

    planCallRecordingFollowUpsMock.mockResolvedValue({
      status: 'FAILED',
      reason: 'unreadable planner response',
    });

    expect(await getPlan({ client })).toEqual({
      status: 'FAILED',
      reason: 'unreadable planner response',
    });
    expect(client.mutation).not.toHaveBeenCalled();
  });

  it('does not save a skipped plan, so a retry follows current settings', async () => {
    const client = buildClient();

    planCallRecordingFollowUpsMock.mockResolvedValue({
      status: 'SKIPPED',
      reason: 'no-tools',
    });

    expect(await getPlan({ client })).toEqual({
      status: 'SKIPPED',
      reason: 'no-tools',
    });
    expect(client.mutation).not.toHaveBeenCalled();
  });

  it('fails without throwing when the attendees cannot be read', async () => {
    const client = buildClient();

    client.query.mockRejectedValue(new Error('network down'));

    expect(await getPlan({ client })).toEqual({
      status: 'FAILED',
      reason: 'network down',
    });
    expect(planCallRecordingFollowUpsMock).not.toHaveBeenCalled();
  });

  it('gives up on a plan that takes too long', async () => {
    vi.useFakeTimers();
    planCallRecordingFollowUpsMock.mockReturnValue(new Promise(() => {}));

    const followUpPlan = getPlan({ client: buildClient() });

    await vi.advanceTimersByTimeAsync(FOLLOW_UP_PLANNING_TIMEOUT_MS);

    expect(await followUpPlan).toEqual({
      status: 'FAILED',
      reason: 'planning timed out',
    });
  });

  it('still returns the plan when saving it fails', async () => {
    const client = buildClient();

    client.mutation.mockRejectedValue(new Error('save failed'));

    expect(await getPlan({ client })).toEqual(PLANNED);
  });
});
