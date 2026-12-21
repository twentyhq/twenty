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
}: {
  summaryMarkdown: string;
  followUpProposals: FollowUpProposal[];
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
  });

  return recapMessage;
};

describe('buildCallRecordingRecapMessages', () => {
  it.each([
    { title: 'Pricing call', expectedTitle: 'Call recap: Pricing call' },
    { title: '', expectedTitle: 'Call recap' },
    { title: undefined, expectedTitle: 'Call recap' },
  ])(
    'titles the conversation $expectedTitle for the meeting title "$title"',
    ({ title, expectedTitle }) => {
      const messages = buildCallRecordingRecapMessages({
        callRecordingId: 'call-recording-1',
        workspaceMemberId: 'member-1',
        calendarEvent: {
          id: 'calendar-event-1',
          title,
          startsAt: '2026-11-27T10:00:00.000Z',
          endsAt: '2026-11-27T10:45:00.000Z',
        },
        summaryMarkdown: '## Gist\nGood call.',
        followUpProposals: [],
      });

      expect(messages.map((message) => message.title)).toEqual([
        expectedTitle,
        expectedTitle,
      ]);
    },
  );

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
