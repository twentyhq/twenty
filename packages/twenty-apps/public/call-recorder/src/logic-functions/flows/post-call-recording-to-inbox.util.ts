import { isNonEmptyArray, isUndefined } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { inboxReferenceRecord } from 'twenty-sdk/logic-function';

import { fetchCalendarChannelOwnerByCalendarChannelId } from 'src/logic-functions/data/fetch-calendar-channel-owner-by-calendar-channel-id.util';
import { fetchCalendarEventsByIds } from 'src/logic-functions/data/fetch-calendar-events-by-ids.util';
import { fetchMemberApplicationVariables } from 'src/logic-functions/data/fetch-member-application-variables.util';
import { findCallRecordingForInbox } from 'src/logic-functions/data/find-call-recording-for-inbox.util';
import { isInboxEnabled } from 'src/logic-functions/data/is-inbox-enabled.util';
import { sendInboxMessageToEachMember } from 'src/logic-functions/data/send-inbox-message-to-each-member.util';
import { buildCallRecordingRecapMessages } from 'src/logic-functions/domain/build-call-recording-recap-messages.util';
import { getCalendarOwnerWorkspaceMemberIds } from 'src/logic-functions/domain/get-calendar-owner-workspace-member-ids.util';
import { getWorkspaceMemberIdsWithInboxRecaps } from 'src/logic-functions/domain/get-workspace-member-ids-with-inbox-recaps.util';
import { isCallRecordingCreatedByCallRecorder } from 'src/logic-functions/domain/is-call-recording-created-by-call-recorder.util';
import { isCallRecordingSummaryAvailable } from 'src/logic-functions/domain/is-call-recording-summary-available.util';
import { isFollowUpToolEnabledForMember } from 'src/logic-functions/domain/is-follow-up-tool-enabled-for-member.util';
import { getCallRecordingFollowUpPlan } from 'src/logic-functions/flows/get-call-recording-follow-up-plan.util';
import { type CalendarEventRecord } from 'src/logic-functions/types/calendar-event-record.type';
import { type CallRecordingFollowUpPlan } from 'src/logic-functions/types/call-recording-follow-up-plan.type';
import { type FollowUpProposal } from 'src/logic-functions/types/follow-up-proposal.type';
import { type MemberApplicationVariables } from 'src/logic-functions/types/member-application-variables.type';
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
        | 'no-workspace-members';
    }
  | {
      outcome: 'sent';
      workspaceMemberCount: number;
      recapWorkspaceMemberCount: number;
      skippedWorkspaceMemberCount: number;
    };

// Read at send time so a retry follows settings changed since the plan was made.
const getFollowUpProposals = ({
  followUpPlan,
  workspaceMemberId,
  memberVariables,
}: {
  followUpPlan: CallRecordingFollowUpPlan | undefined;
  workspaceMemberId: string;
  memberVariables: MemberApplicationVariables['variables'];
}): FollowUpProposal[] =>
  followUpPlan?.status === 'PLANNED'
    ? (
        followUpPlan.proposalsByWorkspaceMemberId[workspaceMemberId] ?? []
      ).filter(({ toolName }) =>
        isFollowUpToolEnabledForMember({ toolName, memberVariables }),
      )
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
  isToolEnabled,
}: {
  callRecording: { id: string; followUpPlan: unknown };
  summaryMarkdown: string;
  calendarEvent: CalendarEventRecord;
  recapWorkspaceMemberIds: string[];
  isToolEnabled: (toolName: string) => boolean;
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
    isToolEnabled,
  });
};

export const postCallRecordingToInbox = async ({
  client,
  callRecordingId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  callRecordingId: string;
}): Promise<PostCallRecordingToInboxResult> => {
  const metadataClient = new MetadataApiClient({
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
    : { skippedWorkspaceMemberIds: [], failedSends: [] };
  const memberVariablesByWorkspaceMemberId = new Map(
    memberApplicationVariables.map(({ workspaceMemberId, variables }) => [
      workspaceMemberId,
      variables,
    ]),
  );
  const getMemberVariables = (workspaceMemberId: string) =>
    memberVariablesByWorkspaceMemberId.get(workspaceMemberId) ?? [];
  const followUpPlan = await getFollowUpPlanForRecaps({
    callRecording,
    summaryMarkdown,
    calendarEvent,
    recapWorkspaceMemberIds,
    isToolEnabled: (toolName) =>
      recapWorkspaceMemberIds.some((workspaceMemberId) =>
        isFollowUpToolEnabledForMember({
          toolName,
          memberVariables: getMemberVariables(workspaceMemberId),
        }),
      ),
  });
  const recapResult = await sendInboxMessageToEachMember({
    workspaceMemberIds: recapWorkspaceMemberIds,
    buildMessages: (workspaceMemberId) =>
      buildCallRecordingRecapMessages({
        callRecordingId: callRecording.id,
        workspaceMemberId,
        calendarEvent,
        summaryMarkdown,
        followUpProposals: getFollowUpProposals({
          followUpPlan,
          workspaceMemberId,
          memberVariables: getMemberVariables(workspaceMemberId),
        }),
        isFollowUpToolEnabled: (toolName) =>
          isFollowUpToolEnabledForMember({
            toolName,
            memberVariables: getMemberVariables(workspaceMemberId),
          }),
      }),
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
  };
};
