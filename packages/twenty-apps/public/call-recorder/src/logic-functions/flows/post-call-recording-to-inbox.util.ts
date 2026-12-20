import { isNonEmptyArray, isUndefined } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { inboxReferenceRecord } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { attachRecordsToInboxThreads } from 'src/logic-functions/data/attach-records-to-inbox-threads.util';
import { INBOX_MESSAGE_TOOL_CALLS_MAX_COUNT } from 'src/logic-functions/constants/inbox-message-tool-calls-max-count';
import { INBOX_MESSAGE_MAX_MEETING_AGE_HOURS } from 'src/logic-functions/constants/inbox-message-max-meeting-age-hours';
import { fetchCalendarChannelOwnerByCalendarChannelId } from 'src/logic-functions/data/fetch-calendar-channel-owner-by-calendar-channel-id.util';
import { fetchCalendarEventsByIds } from 'src/logic-functions/data/fetch-calendar-events-by-ids.util';
import { fetchFollowUpAttendees } from 'src/logic-functions/data/fetch-follow-up-attendees.util';
import { fetchMemberApplicationVariables } from 'src/logic-functions/data/fetch-member-application-variables.util';
import { fetchProposableFollowUpTools } from 'src/logic-functions/data/fetch-proposable-follow-up-tools.util';
import { findCallRecordingForInbox } from 'src/logic-functions/data/find-call-recording-for-inbox.util';
import { isInboxEnabled } from 'src/logic-functions/data/is-inbox-enabled.util';
import { sendInboxMessageToEachMember } from 'src/logic-functions/data/send-inbox-message-to-each-member.util';
import { buildCallRecordingRecapMessages } from 'src/logic-functions/domain/build-call-recording-recap-messages.util';
import { buildSummaryFollowUpProposals } from 'src/logic-functions/domain/build-summary-follow-up-proposals.util';
import { extractCallRecordingSummaryActionItems } from 'src/logic-functions/domain/extract-call-recording-summary-action-items.util';
import { getCalendarOwnerWorkspaceMemberIds } from 'src/logic-functions/domain/get-calendar-owner-workspace-member-ids.util';
import { getWorkspaceMemberIdsWithInboxRecaps } from 'src/logic-functions/domain/get-workspace-member-ids-with-inbox-recaps.util';
import { isCallRecordingCreatedByCallRecorder } from 'src/logic-functions/domain/is-call-recording-created-by-call-recorder.util';
import { getMeetingEndTime } from 'src/logic-functions/domain/get-meeting-end-time.util';
import { isCallRecordingSummaryAvailable } from 'src/logic-functions/domain/is-call-recording-summary-available.util';
import { getCallRecordingFollowUpPlan } from 'src/logic-functions/flows/get-call-recording-follow-up-plan.util';
import { type CalendarEventRecord } from 'src/logic-functions/types/calendar-event-record.type';
import { type CallRecordingFollowUpPlan } from 'src/logic-functions/types/call-recording-follow-up-plan.type';
import { type FollowUpAttendee } from 'src/logic-functions/types/follow-up-attendee.type';
import { type FollowUpProposal } from 'src/logic-functions/types/follow-up-proposal.type';
import { type ProposableFollowUpTool } from 'src/logic-functions/types/proposable-follow-up-tool.type';
import { buildStepFailure } from 'src/logic-functions/utils/build-step-failure.util';
import { createCoreApiClientRunningAsApplication } from 'src/logic-functions/utils/create-core-api-client-running-as-application.util';
import { fetchWithRateLimitRetry } from 'src/logic-functions/utils/fetch-with-rate-limit-retry.util';
import { isCallRecorderFollowUpActionsEnabled } from 'src/logic-functions/utils/is-call-recorder-follow-up-actions-enabled.util';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

type PostCallRecordingToInboxResult =
  | {
      outcome:
        | 'inbox-disabled'
        | 'not-found'
        | 'not-app-recording'
        | 'no-summary'
        | 'meeting-too-old'
        | 'no-workspace-members';
    }
  | {
      outcome: 'sent';
      workspaceMemberCount: number;
      recapWorkspaceMemberCount: number;
      skippedWorkspaceMemberCount: number;
      failedRecordLinkCount: number;
    };

const getFollowUpProposals = ({
  followUpPlan,
  workspaceMemberId,
}: {
  followUpPlan: CallRecordingFollowUpPlan | undefined;
  workspaceMemberId: string;
}): FollowUpProposal[] =>
  followUpPlan?.status === 'PLANNED'
    ? (followUpPlan.proposalsByWorkspaceMemberId[workspaceMemberId] ?? [])
    : [];

const buildRecordingReadyMessageKey = (workspaceMemberId: string): string =>
  `call-recording-ready-${workspaceMemberId}`;

const sendRecordingReadyMessages = ({
  callRecordingId,
  workspaceMemberIds,
}: {
  callRecordingId: string;
  workspaceMemberIds: string[];
}) =>
  inboxReferenceRecord({
    objectNameSingular: 'callRecording',
    recordId: callRecordingId,
  })
    .then((callRecordingReference) =>
      sendInboxMessageToEachMember({
        workspaceMemberIds,
        buildMessages: (workspaceMemberId) => [
          {
            threadKey: buildRecordingReadyMessageKey(workspaceMemberId),
            idempotencyKey: buildRecordingReadyMessageKey(workspaceMemberId),
            title: 'Your call recording is ready',
            text: `Your call was recorded: ${callRecordingReference}. Open it to read the summary and the transcript.`,
          },
        ],
      }),
    )
    // A missing link fails these sends only, so the recaps still go out.
    .catch((error: unknown) => ({
      threadIdByWorkspaceMemberId: new Map<string, string>(),
      skippedWorkspaceMemberIds: [],
      failedSends: workspaceMemberIds.map((workspaceMemberId) => ({
        workspaceMemberId,
        error,
      })),
    }));

const getFollowUpPlanForRecaps = async ({
  callRecording,
  summaryMarkdown,
  calendarEvent,
  recapWorkspaceMemberIds,
}: {
  callRecording: { id: string; followUpPlan: unknown };
  summaryMarkdown: string;
  calendarEvent: CalendarEventRecord;
  recapWorkspaceMemberIds: string[];
}): Promise<CallRecordingFollowUpPlan | undefined> => {
  if (
    !isCallRecorderFollowUpActionsEnabled() ||
    !isNonEmptyArray(recapWorkspaceMemberIds)
  ) {
    return undefined;
  }

  return getCallRecordingFollowUpPlan({
    // The app proposes the actions, so it plans with its own tools whoever saved the summary.
    client: createCoreApiClientRunningAsApplication(),
    metadataClient: new MetadataApiClient({
      runAs: 'application',
      fetch: fetchWithRateLimitRetry,
    }),
    callRecordingId: callRecording.id,
    savedFollowUpPlan: callRecording.followUpPlan,
    summaryMarkdown,
    calendarEvent,
    recipientWorkspaceMemberIds: new Set(recapWorkspaceMemberIds),
  });
};

type SummaryFollowUpContext = {
  attendees: FollowUpAttendee[];
  tools: ProposableFollowUpTool[];
};

const fetchSummaryFollowUpContext = async (
  calendarEventId: string,
): Promise<SummaryFollowUpContext | undefined> => {
  try {
    const [tools, attendees] = await Promise.all([
      fetchProposableFollowUpTools(
        new MetadataApiClient({
          runAs: 'application',
          fetch: fetchWithRateLimitRetry,
        }),
      ),
      fetchFollowUpAttendees({
        client: createCoreApiClientRunningAsApplication(),
        calendarEventId,
      }),
    ]);

    return { tools, attendees };
  } catch (error) {
    buildStepFailure('call recording summary follow-ups', error);

    return undefined;
  }
};

export const postCallRecordingToInbox = async ({
  client,
  callRecordingId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  callRecordingId: string;
}): Promise<PostCallRecordingToInboxResult> => {
  const metadataClient = new MetadataApiClient({
    runAs: 'application',
    fetch: fetchWithRateLimitRetry,
  });
  const isEnabled = await isInboxEnabled({ metadataClient });

  if (!isEnabled) {
    return { outcome: 'inbox-disabled' };
  }

  const callRecording = await findCallRecordingForInbox({
    client,
    callRecordingId,
  });

  if (isUndefined(callRecording)) {
    return { outcome: 'not-found' };
  }

  if (!isCallRecordingCreatedByCallRecorder(callRecording.createdBy)) {
    return { outcome: 'not-app-recording' };
  }

  const { summaryMarkdown } = callRecording;

  if (
    isUndefined(summaryMarkdown) ||
    !isCallRecordingSummaryAvailable(summaryMarkdown)
  ) {
    return { outcome: 'no-summary' };
  }

  const [calendarEvent] = isNonEmptyString(callRecording.calendarEventId)
    ? await fetchCalendarEventsByIds(client, [callRecording.calendarEventId])
    : [];

  if (
    isUndefined(calendarEvent) ||
    !isNonEmptyArray(calendarEvent.calendarChannelIds)
  ) {
    return { outcome: 'no-workspace-members' };
  }

  const meetingEndTime = getMeetingEndTime({
    startsAt: calendarEvent.startsAt,
    endsAt: calendarEvent.endsAt,
  });

  if (
    !isUndefined(meetingEndTime) &&
    Date.now() - meetingEndTime >=
      INBOX_MESSAGE_MAX_MEETING_AGE_HOURS * 60 * 60 * 1000
  ) {
    return { outcome: 'meeting-too-old' };
  }

  const [calendarChannelOwnerByCalendarChannelId, memberApplicationVariables] =
    await Promise.all([
      fetchCalendarChannelOwnerByCalendarChannelId(),
      fetchMemberApplicationVariables(),
    ]);
  const workspaceMemberIds = getCalendarOwnerWorkspaceMemberIds({
    calendarChannelIds: calendarEvent.calendarChannelIds,
    calendarChannelOwnerByCalendarChannelId,
    memberApplicationVariables,
  });

  if (!isNonEmptyArray(workspaceMemberIds)) {
    return { outcome: 'no-workspace-members' };
  }

  const workspaceMemberIdsWithInboxRecaps =
    getWorkspaceMemberIdsWithInboxRecaps(memberApplicationVariables);
  const hasInboxRecaps = (workspaceMemberId: string): boolean =>
    workspaceMemberIdsWithInboxRecaps.has(workspaceMemberId);
  const recapWorkspaceMemberIds = workspaceMemberIds.filter(hasInboxRecaps);
  const recordingReadyWorkspaceMemberIds = workspaceMemberIds.filter(
    (workspaceMemberId) => !hasInboxRecaps(workspaceMemberId),
  );
  // Sent first, so members without recaps do not wait for the plan.
  const recordingReadyResult = isNonEmptyArray(recordingReadyWorkspaceMemberIds)
    ? await sendRecordingReadyMessages({
        callRecordingId: callRecording.id,
        workspaceMemberIds: recordingReadyWorkspaceMemberIds,
      })
    : {
        threadIdByWorkspaceMemberId: new Map<string, string>(),
        skippedWorkspaceMemberIds: [],
        failedSends: [],
      };
  const followUpPlan = await getFollowUpPlanForRecaps({
    callRecording,
    summaryMarkdown,
    calendarEvent,
    recapWorkspaceMemberIds,
  });
  const plannedProposalsByWorkspaceMemberId = new Map(
    recapWorkspaceMemberIds.map((workspaceMemberId) => [
      workspaceMemberId,
      getFollowUpProposals({ followUpPlan, workspaceMemberId }),
    ]),
  );
  const needsSummaryFollowUps =
    isDefined(extractCallRecordingSummaryActionItems(summaryMarkdown)) &&
    [...plannedProposalsByWorkspaceMemberId.values()].some(
      (proposals) => !isNonEmptyArray(proposals),
    );
  const summaryFollowUpContext = needsSummaryFollowUps
    ? await fetchSummaryFollowUpContext(calendarEvent.id)
    : undefined;
  const getRecapFollowUpProposals = (
    workspaceMemberId: string,
  ): FollowUpProposal[] => {
    const plannedProposals =
      plannedProposalsByWorkspaceMemberId.get(workspaceMemberId) ?? [];

    if (
      isNonEmptyArray(plannedProposals) ||
      isUndefined(summaryFollowUpContext)
    ) {
      return plannedProposals;
    }

    return buildSummaryFollowUpProposals({
      summaryMarkdown,
      meetingTitle: calendarEvent.title,
      workspaceMemberId,
      recipientWorkspaceMemberIds: new Set(recapWorkspaceMemberIds),
      attendees: summaryFollowUpContext.attendees,
      tools: summaryFollowUpContext.tools,
      maxCount: INBOX_MESSAGE_TOOL_CALLS_MAX_COUNT,
    });
  };
  const recapResult = await sendInboxMessageToEachMember({
    workspaceMemberIds: recapWorkspaceMemberIds,
    buildMessages: (workspaceMemberId) =>
      buildCallRecordingRecapMessages({
        callRecordingId: callRecording.id,
        workspaceMemberId,
        calendarEvent,
        summaryMarkdown,
        followUpProposals: getRecapFollowUpProposals(workspaceMemberId),
      }),
  });
  const { failedAttachmentCount } = await attachRecordsToInboxThreads({
    client,
    calendarEventId: calendarEvent.id,
    threadIds: [...recapResult.threadIdByWorkspaceMemberId.values()],
  });
  const failedSends = [
    ...recapResult.failedSends,
    ...recordingReadyResult.failedSends,
  ];

  if (isNonEmptyArray(failedSends)) {
    const [{ workspaceMemberId, error }] = failedSends;

    throw new Error(
      `${failedSends.length} of ${workspaceMemberIds.length} inbox messages failed for call recording ${callRecording.id}, first for workspace member ${workspaceMemberId}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }

  return {
    outcome: 'sent',
    workspaceMemberCount: workspaceMemberIds.length,
    recapWorkspaceMemberCount: recapWorkspaceMemberIds.length,
    skippedWorkspaceMemberCount:
      recapResult.skippedWorkspaceMemberIds.length +
      recordingReadyResult.skippedWorkspaceMemberIds.length,
    failedRecordLinkCount: failedAttachmentCount,
  };
};
