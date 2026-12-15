import { describe, expect, it } from 'vitest';

import {
  ALEX_WORKSPACE_MEMBER_ID,
  ANA_PERSON_ID,
  ATTENDEES,
  RECIPIENT_WORKSPACE_MEMBER_IDS,
  SAM_WORKSPACE_MEMBER_ID,
  SEND_EMAIL_TOOL,
  TRANSCRIPT,
} from 'src/logic-functions/__tests__/follow-up-planner-fixtures';
import { buildFollowUpPlannerPrompt } from 'src/logic-functions/domain/build-follow-up-planner-prompt.util';

const buildPrompt = (transcript: typeof TRANSCRIPT) =>
  buildFollowUpPlannerPrompt({
    title: 'Pricing call',
    startsAt: '2026-11-27T10:00:00.000Z',
    attendees: ATTENDEES,
    recipientWorkspaceMemberIds: RECIPIENT_WORKSPACE_MEMBER_IDS,
    tools: [SEND_EMAIL_TOOL],
    notesMarkdown: '  ## Gist\nAna wants the pricing.  ',
    transcript,
  });

describe('buildFollowUpPlannerPrompt', () => {
  it('lists the meeting, attendees, tools, notes and transcript', () => {
    const prompt = buildPrompt(TRANSCRIPT);

    expect(prompt).toContain(
      'Meeting: Pricing call on 2026-11-27T10:00:00.000Z',
    );
    expect(prompt).toContain(
      `- a1: Alex Kim, <alex@acme.com>, organizer, workspace member id ${ALEX_WORKSPACE_MEMBER_ID}, receives the recap`,
    );
    expect(prompt).toContain(
      `- a2: Sam Lee, <sam@acme.com>, workspace member id ${SAM_WORKSPACE_MEMBER_ID}\n`,
    );
    expect(prompt).toContain(
      `- a3: Ana Ruiz, <ana@customer.com>, person id ${ANA_PERSON_ID}`,
    );
    expect(prompt).toContain(
      `### send_email\nSend an email.\nInput schema: ${JSON.stringify(SEND_EMAIL_TOOL.inputSchema)}`,
    );
    expect(prompt).toContain('Notes:\n## Gist\nAna wants the pricing.');
    expect(prompt).toContain(
      'Transcript:\n[1:01] Ana Ruiz: Can you send the pricing?\n[1:04] Alex Kim: Yes, I will send it today.',
    );
  });

  it('returns undefined when the transcript has no line', () => {
    expect(buildPrompt([])).toBeUndefined();
  });
});
