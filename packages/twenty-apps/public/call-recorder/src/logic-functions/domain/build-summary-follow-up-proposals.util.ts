import { isNonEmptyArray } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { CALL_RECORDING_SUMMARY_ACTION_ITEMS_HEADING } from 'src/constants/call-recording-summary-action-items-heading';
import { SEND_EMAIL_TOOL_NAME } from 'src/constants/send-email-tool-name';
import { CREATE_ONE_TASK_TOOL_NAME } from 'src/constants/create-one-task-tool-name';
import { buildFollowUpToolArgumentsSchema } from 'src/logic-functions/domain/build-follow-up-tool-arguments-schema.util';
import { extractCallRecordingSummaryActionItems } from 'src/logic-functions/domain/extract-call-recording-summary-action-items.util';
import { extractCallRecordingSummaryGist } from 'src/logic-functions/domain/extract-call-recording-summary-gist.util';
import { extractCallRecordingSummarySectionLines } from 'src/logic-functions/domain/extract-call-recording-summary-section-lines.util';
import { type FollowUpAttendee } from 'src/logic-functions/types/follow-up-attendee.type';
import { type FollowUpProposal } from 'src/logic-functions/types/follow-up-proposal.type';
import { type ProposableFollowUpTool } from 'src/logic-functions/types/proposable-follow-up-tool.type';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

const OWNER_LINE_PATTERN = /^\*\*(.+?)\*\*:?$/;
const LIST_ITEM_PATTERN = /^(?:[-*]|\d+\.)\s+(.+)$/;
const UNASSIGNED_OWNER = 'unassigned';

const extractTaskTitles = (summaryMarkdown: string): string[] => {
  if (!isDefined(extractCallRecordingSummaryActionItems(summaryMarkdown))) {
    return [];
  }

  const lines = extractCallRecordingSummarySectionLines({
    summaryMarkdown,
    heading: CALL_RECORDING_SUMMARY_ACTION_ITEMS_HEADING,
  });
  const titles: string[] = [];
  let owner: string | undefined;

  for (const line of lines) {
    const ownerMatch = OWNER_LINE_PATTERN.exec(line);

    if (isDefined(ownerMatch)) {
      owner = ownerMatch[1].trim();
      continue;
    }

    const item = LIST_ITEM_PATTERN.exec(line)?.[1].trim();

    if (!isNonEmptyString(item)) {
      continue;
    }

    titles.push(
      isNonEmptyString(owner) && owner.toLowerCase() !== UNASSIGNED_OWNER
        ? `${owner}: ${item}`
        : item,
    );
  }

  return titles;
};

const getExternalAttendees = (
  attendees: FollowUpAttendee[],
): (FollowUpAttendee & { email: string })[] => {
  const seenEmails = new Set<string>();

  return attendees.filter(
    (attendee): attendee is FollowUpAttendee & { email: string } => {
      const email = attendee.email?.trim().toLowerCase();

      if (
        !isNonEmptyString(email) ||
        isNonEmptyString(attendee.workspaceMemberId) ||
        seenEmails.has(email)
      ) {
        return false;
      }

      seenEmails.add(email);

      return true;
    },
  );
};

const buildGreeting = (attendees: FollowUpAttendee[]): string => {
  const firstNames = attendees
    .map((attendee) => attendee.name?.trim().split(/\s+/)[0])
    .filter(isNonEmptyString);

  if (!isNonEmptyArray(firstNames)) {
    return 'Hi,';
  }

  return firstNames.length === 1
    ? `Hi ${firstNames[0]},`
    : `Hi ${firstNames.slice(0, -1).join(', ')} and ${firstNames[firstNames.length - 1]},`;
};

const buildEmailProposal = ({
  meetingTitle,
  gist,
  taskTitles,
  recipients,
}: {
  meetingTitle?: string;
  gist?: string;
  taskTitles: string[];
  recipients: (FollowUpAttendee & { email: string })[];
}): FollowUpProposal => {
  const text = [
    buildGreeting(recipients),
    ['Thanks for your time today.', gist].filter(isNonEmptyString).join(' '),
    isNonEmptyArray(taskTitles)
      ? `Next steps:\n${taskTitles.map((title) => `- ${title}`).join('\n')}`
      : undefined,
  ]
    .filter(isNonEmptyString)
    .join('\n\n');
  const recipientLabels = recipients.map(
    (recipient) => recipient.name?.trim() || recipient.email,
  );

  return {
    toolName: SEND_EMAIL_TOOL_NAME,
    arguments: {
      recipients: {
        to: recipients.map(({ email }) => email.trim()).join(', '),
      },
      subject: isNonEmptyString(meetingTitle)
        ? `Follow-up: ${meetingTitle.trim()}`
        : 'Follow-up from our call',
      body: { type: 'text', text },
    },
    summary: `Send the follow-up to ${recipientLabels.join(', ')}`,
  };
};

export const buildSummaryFollowUpProposals = ({
  summaryMarkdown,
  meetingTitle,
  workspaceMemberId,
  attendees,
  tools,
  maxCount,
}: {
  summaryMarkdown: string;
  meetingTitle?: string;
  workspaceMemberId: string;
  attendees: FollowUpAttendee[];
  tools: Pick<ProposableFollowUpTool, 'name' | 'inputSchema'>[];
  maxCount: number;
}): FollowUpProposal[] => {
  const taskTitles = extractTaskTitles(summaryMarkdown);

  if (!isNonEmptyArray(taskTitles)) {
    return [];
  }

  const recipients = getExternalAttendees(attendees);
  const emailProposals = isNonEmptyArray(recipients)
    ? [
        buildEmailProposal({
          meetingTitle,
          gist: extractCallRecordingSummaryGist(summaryMarkdown),
          taskTitles,
          recipients,
        }),
      ]
    : [];
  const taskProposals = taskTitles.map<FollowUpProposal>((title) => ({
    toolName: CREATE_ONE_TASK_TOOL_NAME,
    arguments: { title, assigneeId: workspaceMemberId },
    summary: `Create the task "${title}"`,
  }));
  const toolByName = new Map(tools.map((tool) => [tool.name, tool]));
  const isValidProposal = (proposal: FollowUpProposal): boolean => {
    const tool = toolByName.get(proposal.toolName);
    const argumentsSchema = isDefined(tool)
      ? buildFollowUpToolArgumentsSchema(tool)
      : undefined;

    return (
      isDefined(argumentsSchema) &&
      argumentsSchema.safeParse(proposal.arguments).success
    );
  };
  const validEmailProposals = emailProposals.filter(isValidProposal);

  return [
    ...taskProposals
      .filter(isValidProposal)
      .slice(0, maxCount - validEmailProposals.length),
    ...validEmailProposals,
  ];
};
