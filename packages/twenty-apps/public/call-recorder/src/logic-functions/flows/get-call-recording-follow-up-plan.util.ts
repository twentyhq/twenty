import { type CoreApiClient } from 'twenty-client-sdk/core';
import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';

import { FOLLOW_UP_PLANNING_TIMEOUT_MS } from 'src/logic-functions/constants/follow-up-planning-timeout-ms';
import { fetchFollowUpAttendees } from 'src/logic-functions/data/fetch-follow-up-attendees.util';
import { findCallRecordingForSummary } from 'src/logic-functions/data/find-call-recording-for-summary.util';
import { updateCallRecording } from 'src/logic-functions/data/update-call-recording.util';
import { parseCallRecordingFollowUpPlan } from 'src/logic-functions/domain/parse-call-recording-follow-up-plan.util';
import { planCallRecordingFollowUps } from 'src/logic-functions/flows/plan-call-recording-follow-ups.util';
import { type CalendarEventRecord } from 'src/logic-functions/types/calendar-event-record.type';
import { type CallRecordingFollowUpPlan } from 'src/logic-functions/types/call-recording-follow-up-plan.type';
import { buildStepFailure } from 'src/logic-functions/utils/build-step-failure.util';
import { resolveWithinTimeout } from 'src/logic-functions/utils/resolve-within-timeout.util';

type GetCallRecordingFollowUpPlanInput = {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  metadataClient: Pick<MetadataApiClient, 'query'>;
  callRecordingId: string;
  savedFollowUpPlan: unknown;
  summaryMarkdown: string;
  calendarEvent: Pick<CalendarEventRecord, 'id' | 'title' | 'startsAt'>;
  recipientWorkspaceMemberIds: ReadonlySet<string>;
  isToolEnabled: (toolName: string) => boolean;
};

const planFollowUps = async ({
  client,
  metadataClient,
  callRecordingId,
  summaryMarkdown,
  calendarEvent,
  recipientWorkspaceMemberIds,
  isToolEnabled,
}: Omit<
  GetCallRecordingFollowUpPlanInput,
  'savedFollowUpPlan'
>): Promise<CallRecordingFollowUpPlan> => {
  try {
    const [callRecording, attendees] = await Promise.all([
      findCallRecordingForSummary(client, { id: callRecordingId }),
      fetchFollowUpAttendees({ client, calendarEventId: calendarEvent.id }),
    ]);

    return await planCallRecordingFollowUps({
      metadataClient,
      title: calendarEvent.title,
      startsAt: calendarEvent.startsAt,
      attendees,
      recipientWorkspaceMemberIds,
      notesMarkdown: summaryMarkdown,
      transcript: callRecording?.transcript,
      isToolEnabled,
    });
  } catch (error) {
    return {
      status: 'FAILED',
      reason: error instanceof Error ? error.message : String(error),
    };
  }
};

// Saved so a retry reuses it instead of running the agent again; failed plans are not.
export const getCallRecordingFollowUpPlan = async ({
  savedFollowUpPlan,
  ...input
}: GetCallRecordingFollowUpPlanInput): Promise<CallRecordingFollowUpPlan> => {
  const savedPlan = parseCallRecordingFollowUpPlan(savedFollowUpPlan);

  if (isDefined(savedPlan)) {
    return savedPlan;
  }

  const followUpPlan = await resolveWithinTimeout({
    promise: planFollowUps(input),
    timeoutMs: FOLLOW_UP_PLANNING_TIMEOUT_MS,
    timeoutValue: { status: 'FAILED', reason: 'planning timed out' },
  });

  if (followUpPlan.status === 'FAILED') {
    buildStepFailure('call recording follow-up planning', followUpPlan.reason);
  }

  if (followUpPlan.status !== 'PLANNED') {
    return followUpPlan;
  }

  try {
    await updateCallRecording(input.client, {
      id: input.callRecordingId,
      data: { followUpPlan },
    });
  } catch (error) {
    buildStepFailure('call recording follow-up plan save', error);
  }

  return followUpPlan;
};
