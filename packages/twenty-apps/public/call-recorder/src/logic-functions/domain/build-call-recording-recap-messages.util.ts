import { isNonEmptyArray } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { CREATE_ONE_TASK_TOOL_NAME } from 'src/constants/create-one-task-tool-name';
import { SEND_EMAIL_TOOL_NAME } from 'src/constants/send-email-tool-name';
import { SHOW_CALL_RECORDING_MEETING_CARD_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { INBOX_MESSAGE_TOOL_CALLS_MAX_COUNT } from 'src/logic-functions/constants/inbox-message-tool-calls-max-count';
import { extractCallRecordingSummaryActionItems } from 'src/logic-functions/domain/extract-call-recording-summary-action-items.util';
import { extractCallRecordingSummaryGist } from 'src/logic-functions/domain/extract-call-recording-summary-gist.util';
import { type CalendarEventRecord } from 'src/logic-functions/types/calendar-event-record.type';
import { type CallRecordingMeetingCardInput } from 'src/logic-functions/types/call-recording-meeting-card-input.type';
import { type FollowUpProposal } from 'src/logic-functions/types/follow-up-proposal.type';
import { type InboxMessage } from 'src/logic-functions/types/inbox-message.type';
import { formatUtcDateTime } from 'src/logic-functions/utils/format-utc-date-time.util';

type InboxToolCall = NonNullable<InboxMessage['toolCalls']>[number];

const FOLLOW_UPS_TEXT = 'Here are the follow-ups from the call.';

const FOLLOW_UP_QUESTION_OPTIONS = [
  { toolName: CREATE_ONE_TASK_TOOL_NAME, label: 'Create the follow-up tasks' },
  { toolName: SEND_EMAIL_TOOL_NAME, label: 'Draft a follow-up email' },
];

const buildFollowUpQuestions = (
  isFollowUpToolEnabled: (toolName: string) => boolean,
): InboxToolCall[] => {
  const options = FOLLOW_UP_QUESTION_OPTIONS.filter(({ toolName }) =>
    isFollowUpToolEnabled(toolName),
  ).map(({ label }) => ({ label }));

  // ask_question takes 2 to 4 options.
  if (options.length < 2) {
    return [];
  }

  return [
    {
      toolName: 'ask_question',
      input: {
        header: 'Follow-up',
        question: 'Do you want a hand with the follow-up?',
        options,
      },
    },
  ];
};

const buildProposalToolCalls = (
  followUpProposals: FollowUpProposal[],
): InboxToolCall[] =>
  followUpProposals.map((followUpProposal) => ({
    toolName: 'propose_tool_call',
    input: followUpProposal,
  }));

const buildRecapToolCalls = ({
  followUpProposals,
  hasActionItems,
  isFollowUpToolEnabled,
}: {
  followUpProposals: FollowUpProposal[];
  hasActionItems: boolean;
  isFollowUpToolEnabled: (toolName: string) => boolean;
}): InboxToolCall[] => {
  if (isNonEmptyArray(followUpProposals)) {
    return buildProposalToolCalls(followUpProposals);
  }

  return hasActionItems ? buildFollowUpQuestions(isFollowUpToolEnabled) : [];
};

export const buildCallRecordingRecapMessages = ({
  callRecordingId,
  workspaceMemberId,
  calendarEvent,
  summaryMarkdown,
  followUpProposals,
  isFollowUpToolEnabled,
}: {
  callRecordingId: string;
  workspaceMemberId: string;
  calendarEvent: Pick<
    CalendarEventRecord,
    'id' | 'title' | 'startsAt' | 'endsAt'
  >;
  summaryMarkdown: string;
  followUpProposals: FollowUpProposal[];
  isFollowUpToolEnabled: (toolName: string) => boolean;
}): InboxMessage[] => {
  const threadKey = `call-recording-recap-${callRecordingId}-${workspaceMemberId}`;
  const title = calendarEvent.title ?? 'Call recap';
  const meetingCardInput: CallRecordingMeetingCardInput = {
    callRecordingId,
    calendarEventId: calendarEvent.id,
    startsAt: calendarEvent.startsAt,
    endsAt: calendarEvent.endsAt,
  };
  const formattedStartDateTime = formatUtcDateTime(calendarEvent.startsAt);

  const meetingCardMessage: InboxMessage = {
    threadKey,
    idempotencyKey: `call-recording-meeting-card-${callRecordingId}-${workspaceMemberId}`,
    title,
    text: isDefined(formattedStartDateTime)
      ? `Your call on ${formattedStartDateTime} was recorded.`
      : 'Your call was recorded.',
    toolCalls: [
      {
        logicFunctionUniversalIdentifier:
          SHOW_CALL_RECORDING_MEETING_CARD_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        input: meetingCardInput,
        output: meetingCardInput,
      },
    ],
  };

  const gist = extractCallRecordingSummaryGist(summaryMarkdown);
  const actionItems = extractCallRecordingSummaryActionItems(summaryMarkdown);
  const notes = [
    gist,
    isDefined(actionItems) ? `**Action items**\n\n${actionItems}` : undefined,
  ].filter(isDefined);
  // A conversation holds one message awaiting answers, so the rest could not follow.
  const recapToolCalls = buildRecapToolCalls({
    followUpProposals: followUpProposals.slice(
      0,
      INBOX_MESSAGE_TOOL_CALLS_MAX_COUNT,
    ),
    hasActionItems: isDefined(actionItems),
    isFollowUpToolEnabled,
  });

  if (!isNonEmptyArray(notes) && !isNonEmptyArray(recapToolCalls)) {
    return [meetingCardMessage];
  }

  return [
    meetingCardMessage,
    {
      threadKey,
      idempotencyKey: threadKey,
      title,
      text: isNonEmptyArray(notes) ? notes.join('\n\n') : FOLLOW_UPS_TEXT,
      ...(isNonEmptyArray(recapToolCalls) ? { toolCalls: recapToolCalls } : {}),
    },
  ];
};
