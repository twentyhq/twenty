import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CALL_RECORDING_FOLLOW_UP_PLANNER_AGENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  ALEX_WORKSPACE_MEMBER_ID,
  ATTENDEES,
  FOLLOW_UP_EMAIL_ARGUMENTS,
  RECIPIENT_WORKSPACE_MEMBER_IDS,
  SEND_EMAIL_TOOL,
  TRANSCRIPT,
} from 'src/logic-functions/__tests__/follow-up-planner-fixtures';
import { planCallRecordingFollowUps } from 'src/logic-functions/flows/plan-call-recording-follow-ups.util';

const runAgentMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  runAgent: runAgentMock,
}));

const metadataClient = {
  query: vi.fn().mockImplementation(async (query: Record<string, unknown>) => {
    if ('getToolIndex' in query) {
      return { getToolIndex: [] };
    }

    if ('objects' in query) {
      return { objects: { edges: [] } };
    }

    return { getToolInputSchema: SEND_EMAIL_TOOL.inputSchema };
  }),
};

const plan = (recipientWorkspaceMemberIds = RECIPIENT_WORKSPACE_MEMBER_IDS) =>
  planCallRecordingFollowUps({
    metadataClient,
    title: 'Pricing call',
    attendees: ATTENDEES,
    recipientWorkspaceMemberIds,
    notesMarkdown: '## Gist\nAna wants the pricing.',
    transcript: TRANSCRIPT,
    isToolEnabled: () => true,
  });

const answer = (response: string) => ({
  success: true,
  result: { response },
});

describe('planCallRecordingFollowUps', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('asks the planner agent and keeps the actions it can check', async () => {
    runAgentMock.mockResolvedValue(
      answer(
        JSON.stringify({
          actions: [
            {
              owner: 'a1',
              tool: 'send_email',
              arguments: FOLLOW_UP_EMAIL_ARGUMENTS,
              summary: 'Send the pricing to Ana',
            },
            {
              owner: 'a1',
              tool: 'send_email',
              arguments: {
                ...FOLLOW_UP_EMAIL_ARGUMENTS,
                recipients: { to: 'someone@elsewhere.com' },
              },
              summary: 'Send the pricing elsewhere',
            },
          ],
        }),
      ),
    );

    expect(await plan()).toEqual({
      status: 'PLANNED',
      proposalsByWorkspaceMemberId: {
        [ALEX_WORKSPACE_MEMBER_ID]: [
          {
            toolName: 'send_email',
            arguments: FOLLOW_UP_EMAIL_ARGUMENTS,
            summary: 'Send the pricing to Ana',
          },
        ],
      },
      droppedActionCount: 1,
    });
    expect(runAgentMock).toHaveBeenCalledTimes(1);
    expect(runAgentMock).toHaveBeenCalledWith({
      agentUniversalIdentifier:
        CALL_RECORDING_FOLLOW_UP_PLANNER_AGENT_UNIVERSAL_IDENTIFIER,
      input: expect.stringContaining(
        '[1:04] Alex Kim: Yes, I will send it today.',
      ),
    });
  });

  it('skips without asking anything when nobody gets a recap', async () => {
    expect(await plan(new Set())).toEqual({
      status: 'SKIPPED',
      reason: 'no-recipients',
    });
    expect(metadataClient.query).not.toHaveBeenCalled();
    expect(runAgentMock).not.toHaveBeenCalled();
  });

  it('fails without throwing when the answer cannot be read', async () => {
    runAgentMock.mockResolvedValue(answer('I would send an email.'));

    expect(await plan()).toEqual({
      status: 'FAILED',
      reason: 'unreadable planner response',
    });
  });

  it('fails without throwing when the agent run is refused', async () => {
    runAgentMock.mockRejectedValue(new Error('AI credits exhausted'));

    expect(await plan()).toEqual({
      status: 'FAILED',
      reason: 'AI credits exhausted',
    });
  });
});
