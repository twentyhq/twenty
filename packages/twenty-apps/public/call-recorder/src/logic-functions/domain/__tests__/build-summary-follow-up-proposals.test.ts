import { describe, expect, it } from 'vitest';

import {
  ALEX_WORKSPACE_MEMBER_ID,
  ATTENDEES,
  CREATE_ONE_TASK_TOOL,
  RECIPIENT_WORKSPACE_MEMBER_IDS,
  SAM_WORKSPACE_MEMBER_ID,
  SEND_EMAIL_TOOL,
} from 'src/logic-functions/__tests__/follow-up-planner-fixtures';
import { buildSummaryFollowUpProposals } from 'src/logic-functions/domain/build-summary-follow-up-proposals.util';

const SUMMARY =
  '## Gist\nAna wants the pricing.\n\n## Action Items\n**Alex**\n- Send the pricing deck\n- Book a demo\n**Unassigned**\n- Confirm the budget\n\n## Notes\n**Intro** — 0:00';

const build = ({
  summaryMarkdown = SUMMARY,
  workspaceMemberId = ALEX_WORKSPACE_MEMBER_ID,
  recipientWorkspaceMemberIds = RECIPIENT_WORKSPACE_MEMBER_IDS,
  tools = [CREATE_ONE_TASK_TOOL, SEND_EMAIL_TOOL],
  maxCount = 10,
}: {
  summaryMarkdown?: string;
  workspaceMemberId?: string;
  recipientWorkspaceMemberIds?: ReadonlySet<string>;
  tools?: (typeof CREATE_ONE_TASK_TOOL)[];
  maxCount?: number;
} = {}) =>
  buildSummaryFollowUpProposals({
    summaryMarkdown,
    meetingTitle: 'Pricing call',
    workspaceMemberId,
    recipientWorkspaceMemberIds,
    attendees: ATTENDEES,
    tools,
    maxCount,
  });

describe('buildSummaryFollowUpProposals', () => {
  it('proposes a task per action item and a follow-up email to the attendees outside the workspace', () => {
    expect(build()).toEqual([
      {
        toolName: 'create_one_task',
        arguments: {
          title: 'Alex: Send the pricing deck',
          assigneeId: ALEX_WORKSPACE_MEMBER_ID,
        },
        summary: 'Create the task "Alex: Send the pricing deck"',
      },
      {
        toolName: 'create_one_task',
        arguments: {
          title: 'Alex: Book a demo',
          assigneeId: ALEX_WORKSPACE_MEMBER_ID,
        },
        summary: 'Create the task "Alex: Book a demo"',
      },
      {
        toolName: 'create_one_task',
        arguments: {
          title: 'Confirm the budget',
          assigneeId: ALEX_WORKSPACE_MEMBER_ID,
        },
        summary: 'Create the task "Confirm the budget"',
      },
      {
        toolName: 'send_email',
        arguments: {
          recipients: { to: 'ana@customer.com' },
          subject: 'Follow-up: Pricing call',
          body: {
            type: 'text',
            text: 'Hi Ana,\n\nThanks for your time today. Ana wants the pricing.\n\nNext steps:\n- Alex: Send the pricing deck\n- Alex: Book a demo\n- Confirm the budget',
          },
        },
        summary: 'Send the follow-up to Ana Ruiz',
      },
    ]);
  });

  it('gives each item to one recipient: its owner, else the organizer, who also gets the email', () => {
    const recipientWorkspaceMemberIds = new Set([
      ALEX_WORKSPACE_MEMBER_ID,
      SAM_WORKSPACE_MEMBER_ID,
    ]);
    const summaryMarkdown =
      '## Action Items\n**Sam**\n- Book a demo\n**Ana**\n- Send the contract';
    const getProposalSummaries = (workspaceMemberId: string) =>
      build({
        summaryMarkdown,
        workspaceMemberId,
        recipientWorkspaceMemberIds,
      }).map(({ summary }) => summary);

    expect(getProposalSummaries(SAM_WORKSPACE_MEMBER_ID)).toEqual([
      'Create the task "Sam: Book a demo"',
    ]);
    expect(getProposalSummaries(ALEX_WORKSPACE_MEMBER_ID)).toEqual([
      'Create the task "Ana: Send the contract"',
      'Send the follow-up to Ana Ruiz',
    ]);
  });

  it('keeps room for the email within the maximum', () => {
    expect(build({ maxCount: 2 }).map(({ toolName }) => toolName)).toEqual([
      'create_one_task',
      'send_email',
    ]);
  });

  it('leaves out the actions whose tool the app cannot propose', () => {
    expect(
      build({ tools: [SEND_EMAIL_TOOL] }).map(({ toolName }) => toolName),
    ).toEqual(['send_email']);
  });

  it('proposes nothing without action items', () => {
    expect(
      build({
        summaryMarkdown: '## Gist\nGood call.\n\n## Action Items\nNone.',
      }),
    ).toEqual([]);
  });
});
