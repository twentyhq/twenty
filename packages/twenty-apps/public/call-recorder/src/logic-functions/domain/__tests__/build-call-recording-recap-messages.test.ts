import { describe, expect, it } from 'vitest';

import { buildCallRecordingRecapMessages } from 'src/logic-functions/domain/build-call-recording-recap-messages.util';
import { type FollowUpProposal } from 'src/logic-functions/types/follow-up-proposal.type';

const SEND_PRICING: FollowUpProposal = {
  toolName: 'send_email',
  arguments: { subject: 'Pricing' },
  summary: 'Send the pricing to Ana',
};

const buildRecap = ({
  summaryMarkdown,
  followUpProposals,
  isFollowUpToolEnabled = () => true,
}: {
  summaryMarkdown: string;
  followUpProposals: FollowUpProposal[];
  isFollowUpToolEnabled?: (toolName: string) => boolean;
}) => {
  const [, recapMessage] = buildCallRecordingRecapMessages({
    callRecordingId: 'call-recording-1',
    workspaceMemberId: 'member-1',
    calendarEvent: {
      id: 'calendar-event-1',
      title: 'Pricing call',
      startsAt: '2026-11-27T10:00:00.000Z',
      endsAt: '2026-11-27T10:45:00.000Z',
    },
    summaryMarkdown,
    followUpProposals,
    isFollowUpToolEnabled,
  });

  return recapMessage;
};

describe('buildCallRecordingRecapMessages', () => {
  it('ends the notes on the proposed actions, not the question', () => {
    expect(
      buildRecap({
        summaryMarkdown:
          '## Gist\nGood call.\n\n## Action Items\n- Send the pricing',
        followUpProposals: [SEND_PRICING],
      }),
    ).toEqual(
      expect.objectContaining({
        text: 'Good call.\n\n**Action items**\n\n- Send the pricing',
        toolCalls: [{ toolName: 'propose_tool_call', input: SEND_PRICING }],
      }),
    );
  });

  it('proposes at most ten actions', () => {
    expect(
      buildRecap({
        summaryMarkdown: '## Gist\nGood call.',
        followUpProposals: Array.from({ length: 12 }, () => SEND_PRICING),
      })?.toolCalls,
    ).toHaveLength(10);
  });

  it('keeps the question when no action is proposed', () => {
    expect(
      buildRecap({
        summaryMarkdown:
          '## Gist\nGood call.\n\n## Action Items\n- Send the pricing',
        followUpProposals: [],
      })?.toolCalls,
    ).toEqual([expect.objectContaining({ toolName: 'ask_question' })]);
  });

  it.each([
    [
      'only one kind of follow-up is left on',
      (toolName: string) => toolName !== 'create_one_task',
    ],
    ['every kind of follow-up is off', () => false],
  ])('asks nothing when %s', (_, isFollowUpToolEnabled) => {
    const recap = buildRecap({
      summaryMarkdown:
        '## Gist\nGood call.\n\n## Action Items\n- Send the pricing',
      followUpProposals: [],
      isFollowUpToolEnabled,
    });

    expect(recap?.text).toContain('Send the pricing');
    expect(recap?.toolCalls).toBeUndefined();
  });

  it('sends the actions alone when the summary has no gist and no action items', () => {
    expect(
      buildRecap({
        summaryMarkdown: '## Overview\nA short sync.',
        followUpProposals: [SEND_PRICING],
      }),
    ).toEqual(
      expect.objectContaining({
        text: 'Here are the follow-ups from the call.',
        toolCalls: [{ toolName: 'propose_tool_call', input: SEND_PRICING }],
      }),
    );
  });
});
