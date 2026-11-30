import { describe, expect, it } from 'vitest';

import {
  ALEX_WORKSPACE_MEMBER_ID,
  ATTENDEES,
  CREATE_ONE_TASK_TOOL,
  FOLLOW_UP_EMAIL_ARGUMENTS,
  RECIPIENT_WORKSPACE_MEMBER_IDS,
  SEND_EMAIL_TOOL,
} from 'src/logic-functions/__tests__/follow-up-planner-fixtures';
import { resolveFollowUpPlan } from 'src/logic-functions/domain/resolve-follow-up-plan.util';
import { type FollowUpPlannerAction } from 'src/logic-functions/types/follow-up-planner-action.type';

const EMAIL_ACTION: FollowUpPlannerAction = {
  owner: 'a1',
  tool: 'send_email',
  arguments: FOLLOW_UP_EMAIL_ARGUMENTS,
  summary: ' Send the pricing to Ana ',
  evidence: '[1:04]',
};

const TASK_ACTION: FollowUpPlannerAction = {
  owner: 'a1',
  tool: 'create_one_task',
  arguments: {
    title: 'Send the pricing',
    assigneeId: ALEX_WORKSPACE_MEMBER_ID,
    status: 'TODO',
  },
  summary: 'Create your follow-up task',
};

const resolve = (actions: FollowUpPlannerAction[]) =>
  resolveFollowUpPlan({
    actions,
    attendees: ATTENDEES,
    recipientWorkspaceMemberIds: RECIPIENT_WORKSPACE_MEMBER_IDS,
    tools: [SEND_EMAIL_TOOL, CREATE_ONE_TASK_TOOL],
  });

describe('resolveFollowUpPlan', () => {
  it('gives each valid action to its owner, in order', () => {
    expect(resolve([EMAIL_ACTION, TASK_ACTION])).toEqual({
      proposalsByWorkspaceMemberId: {
        [ALEX_WORKSPACE_MEMBER_ID]: [
          {
            toolName: 'send_email',
            arguments: FOLLOW_UP_EMAIL_ARGUMENTS,
            summary: 'Send the pricing to Ana',
          },
          {
            toolName: 'create_one_task',
            arguments: TASK_ACTION.arguments,
            summary: 'Create your follow-up task',
          },
        ],
      },
      droppedActionCount: 0,
    });
  });

  it.each([
    {
      case: 'its owner gets no recap',
      action: { ...EMAIL_ACTION, owner: 'a2' },
    },
    {
      case: 'its owner is not a workspace member',
      action: { ...EMAIL_ACTION, owner: 'a3' },
    },
    { case: 'its owner is unknown', action: { ...EMAIL_ACTION, owner: 'a9' } },
    {
      case: 'its tool was not offered',
      action: { ...EMAIL_ACTION, tool: 'delete_one_person' },
    },
    {
      case: 'its arguments do not match the tool',
      action: {
        ...EMAIL_ACTION,
        arguments: { recipients: { to: 'ana@customer.com' } },
      },
    },
    {
      case: 'it emails an address that is not an attendee',
      action: {
        ...EMAIL_ACTION,
        arguments: {
          ...FOLLOW_UP_EMAIL_ARGUMENTS,
          recipients: { to: 'ana@customer.com, someone@elsewhere.com' },
        },
      },
    },
    {
      case: 'it copies an address that is not an attendee',
      action: {
        ...EMAIL_ACTION,
        arguments: {
          ...FOLLOW_UP_EMAIL_ARGUMENTS,
          recipients: { to: 'ana@customer.com', cc: 'someone@elsewhere.com' },
        },
      },
    },
    {
      case: 'it blind-copies an address that is not an attendee',
      action: {
        ...EMAIL_ACTION,
        arguments: {
          ...FOLLOW_UP_EMAIL_ARGUMENTS,
          recipients: { to: 'ana@customer.com', bcc: 'someone@elsewhere.com' },
        },
      },
    },
    {
      case: 'a recipient carries a display name',
      action: {
        ...EMAIL_ACTION,
        arguments: {
          ...FOLLOW_UP_EMAIL_ARGUMENTS,
          recipients: { to: 'Ana <someone@elsewhere.com>' },
        },
      },
    },
    {
      case: 'a recipient field holds more than addresses',
      action: {
        ...EMAIL_ACTION,
        arguments: {
          ...FOLLOW_UP_EMAIL_ARGUMENTS,
          recipients: { to: 'ana@customer.com and someone@elsewhere.com' },
        },
      },
    },
    {
      case: 'recipients are separated by semicolons',
      action: {
        ...EMAIL_ACTION,
        arguments: {
          ...FOLLOW_UP_EMAIL_ARGUMENTS,
          recipients: { to: 'ana@customer.com; sam@acme.com' },
        },
      },
    },
    {
      case: 'an email only copies its recipients',
      action: {
        ...EMAIL_ACTION,
        arguments: {
          ...FOLLOW_UP_EMAIL_ARGUMENTS,
          recipients: { to: ' ', cc: 'ana@customer.com' },
        },
      },
    },
    {
      case: 'an email has no recipient',
      action: {
        ...EMAIL_ACTION,
        arguments: { ...FOLLOW_UP_EMAIL_ARGUMENTS, recipients: { to: ' ' } },
      },
    },
    {
      case: 'it points at an id that was not given',
      action: {
        ...TASK_ACTION,
        arguments: {
          title: 'Send the pricing',
          assigneeId: '11111111-2222-4333-8444-555555555555',
        },
      },
    },
    { case: 'its summary is blank', action: { ...TASK_ACTION, summary: ' ' } },
  ])('drops an action when $case', ({ action }) => {
    expect(resolve([action, TASK_ACTION])).toEqual({
      proposalsByWorkspaceMemberId: {
        [ALEX_WORKSPACE_MEMBER_ID]: [
          expect.objectContaining({ toolName: 'create_one_task' }),
        ],
      },
      droppedActionCount: 1,
    });
  });

  it('accepts attendees in copy', () => {
    expect(
      resolve([
        {
          ...EMAIL_ACTION,
          arguments: {
            ...FOLLOW_UP_EMAIL_ARGUMENTS,
            recipients: { to: 'ana@customer.com', cc: 'Sam@acme.com' },
          },
        },
      ]).proposalsByWorkspaceMemberId[ALEX_WORKSPACE_MEMBER_ID],
    ).toHaveLength(1);
  });

  it('accepts an address written inside the email text', () => {
    expect(
      resolve([EMAIL_ACTION]).proposalsByWorkspaceMemberId[
        ALEX_WORKSPACE_MEMBER_ID
      ],
    ).toHaveLength(1);
  });
});
