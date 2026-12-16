import { isUndefined } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { CallRecordingRequestStatus } from 'src/logic-functions/constants/call-recording-request-status';
import { CallRecordingStatus } from 'src/logic-functions/constants/call-recording-status';
import { RECALL_BOT_ALREADY_JOINED_STATUS } from 'src/logic-functions/constants/recall-bot-already-joined-status';
import { clearCanceledRecallBot } from 'src/logic-functions/data/clear-canceled-recall-bot.util';
import { fetchCalendarEventsByIds } from 'src/logic-functions/data/fetch-calendar-events-by-ids.util';
import { findCallRecordingsByIds } from 'src/logic-functions/data/find-call-recordings-by-ids.util';
import { getCreditsUnavailableFailureReason } from 'src/logic-functions/data/get-credits-unavailable-failure-reason.util';
import { markCallRecordingNotRecorded } from 'src/logic-functions/data/mark-call-recording-not-recorded.util';
import { updateCallRecording } from 'src/logic-functions/data/update-call-recording.util';
import { computeRecallBotJoinAt } from 'src/logic-functions/domain/compute-recall-bot-join-at.util';
import { applyCallRecorderSettingsToRecallBot } from 'src/logic-functions/flows/apply-call-recorder-settings-to-recall-bot.util';
import { hasUpcomingCalendarEventForCallRecording } from 'src/logic-functions/flows/has-upcoming-calendar-event-for-call-recording.util';
import { cancelRecallBot } from 'src/logic-functions/recall-api/cancel-recall-bot.util';

export type CheckCreditsBeforeRecallBotJoinResult =
  | { status: 'skipped'; reason: string }
  | { status: 'allowed' }
  | { status: 'canceled' }
  | { status: 'blocked'; failureReason: string };

export const checkCreditsBeforeRecallBotJoin = async ({
  client,
  callRecordingId,
  bookedJoinAt,
  now,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  callRecordingId: string;
  bookedJoinAt: string | undefined;
  now: Date;
}): Promise<CheckCreditsBeforeRecallBotJoinResult> => {
  const callRecording = (
    await findCallRecordingsByIds(client, [callRecordingId])
  )[0];

  if (
    isUndefined(callRecording) ||
    callRecording.recordingRequestStatus !==
      CallRecordingRequestStatus.REQUESTED ||
    callRecording.status !== CallRecordingStatus.SCHEDULED ||
    isUndefined(callRecording.externalBotId)
  ) {
    return {
      status: 'skipped',
      reason: 'call recording no longer awaits a scheduled bot',
    };
  }

  const { calendarEventId, externalBotId } = callRecording;

  if (isUndefined(calendarEventId)) {
    return cancelRecordingOfRemovedCalendarEvent({
      client,
      callRecordingId,
      externalBotId,
      now,
    });
  }

  const meetingStartsAt = (
    await fetchCalendarEventsByIds(client, [calendarEventId])
  )[0]?.startsAt;

  if (isUndefined(meetingStartsAt)) {
    return { status: 'skipped', reason: 'meeting has no start time' };
  }

  const joinAt = computeRecallBotJoinAt(meetingStartsAt);

  // A late job must never cut a call that is already being recorded.
  if (now.getTime() >= new Date(joinAt).getTime()) {
    console.warn(
      `[call-recorder] pre-join credit check for callRecording ${callRecordingId} ran after the bot join time; the recording proceeds unchecked`,
    );

    return { status: 'skipped', reason: 'bot join time has passed' };
  }

  const failureReason = await getCreditsUnavailableFailureReason();

  if (isUndefined(failureReason)) {
    await applyCallRecorderSettingsToRecallBot({
      callRecordingId,
      externalBotId,
      meetingStartsAt,
      joinAt,
      bookedJoinAt,
      now,
    });

    return { status: 'allowed' };
  }

  if (!(await cancelRecallBotBeforeJoinOrThrow(externalBotId))) {
    return { status: 'skipped', reason: 'bot has already joined' };
  }

  const didMarkNotRecorded = await markCallRecordingNotRecorded(client, {
    callRecordingId,
    failureReason,
  });

  if (!didMarkNotRecorded) {
    return {
      status: 'skipped',
      reason:
        'call recording reached a terminal status while its bot was being canceled',
    };
  }

  return { status: 'blocked', failureReason };
};

// The booked calendar event is gone, but a copy in another calendar can still hold the meeting.
const cancelRecordingOfRemovedCalendarEvent = async ({
  client,
  callRecordingId,
  externalBotId,
  now,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  callRecordingId: string;
  externalBotId: string;
  now: Date;
}): Promise<CheckCreditsBeforeRecallBotJoinResult> => {
  if (
    await hasUpcomingCalendarEventForCallRecording({
      client,
      callRecordingId,
      now,
    })
  ) {
    return {
      status: 'skipped',
      reason: 'another calendar event still holds the meeting',
    };
  }

  if (!(await cancelRecallBotBeforeJoinOrThrow(externalBotId))) {
    return { status: 'skipped', reason: 'bot has already joined' };
  }

  await updateCallRecording(client, {
    id: callRecordingId,
    data: { recordingRequestStatus: CallRecordingRequestStatus.CANCELED },
  });
  await clearCanceledRecallBot(client, { callRecordingId, externalBotId });

  return { status: 'canceled' };
};

// Delete only, never eject: Recall refuses the delete once the bot has joined, so a late job cannot cut a call.
const cancelRecallBotBeforeJoinOrThrow = async (
  externalBotId: string,
): Promise<boolean> => {
  const cancelResult = await cancelRecallBot({ externalBotId });

  if (cancelResult.ok) {
    return true;
  }

  if (cancelResult.status === RECALL_BOT_ALREADY_JOINED_STATUS) {
    return false;
  }

  throw new Error(
    `Recall bot ${externalBotId} could not be canceled: ${cancelResult.errorMessage}`,
  );
};
