import {
  defineLogicFunction,
  type DatabaseEventPayload,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { isDefined } from 'twenty-sdk/utils';

import {
  POST_CALL_RECORDING_TO_INBOX_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  SEND_CALL_RECORDING_INBOX_MESSAGES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { enqueueLogicFunctionJobs } from 'src/logic-functions/data/enqueue-logic-function-jobs.util';
import { isCallRecordingSummaryAvailable } from 'src/logic-functions/domain/is-call-recording-summary-available.util';
import { buildRetryableStepFailure } from 'src/logic-functions/utils/build-step-failure.util';

const CALL_RECORDING_OBJECT_NAME = 'callRecording';
const SUMMARY_FIELD_NAME = 'summary';

type CallRecordingForDatabaseEvent = {
  id: string;
  summary?: { markdown?: string | null } | null;
};

type CallRecordingUpdateEvent = DatabaseEventPayload<
  ObjectRecordUpdateEvent<CallRecordingForDatabaseEvent>
>;

type CallRecordingDatabaseEvent = Pick<
  CallRecordingUpdateEvent,
  'name' | 'recordId'
> & { properties: Partial<CallRecordingUpdateEvent['properties']> };

export const postCallRecordingToInboxHandler = async (
  event: CallRecordingDatabaseEvent,
): Promise<object> => {
  const updatedFields = event.properties.updatedFields ?? [];

  if (
    event.name !== `${CALL_RECORDING_OBJECT_NAME}.updated` ||
    !updatedFields.includes(SUMMARY_FIELD_NAME)
  ) {
    return { skipped: true, reason: 'not a summary update' };
  }

  const summaryDiff = event.properties.diff?.summary;

  if (
    isDefined(summaryDiff) &&
    (isCallRecordingSummaryAvailable(summaryDiff.before?.markdown) ||
      !isCallRecordingSummaryAvailable(summaryDiff.after?.markdown))
  ) {
    return { skipped: true, reason: 'summary did not become available' };
  }

  // A queued job runs with no member behind it, so the messages go out as the app.
  try {
    await enqueueLogicFunctionJobs({
      logicFunctionUniversalIdentifier:
        SEND_CALL_RECORDING_INBOX_MESSAGES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      payloads: [{ callRecordingId: event.recordId }],
    });

    return { callRecordingId: event.recordId, outcome: 'enqueued' };
  } catch (error) {
    throw buildRetryableStepFailure('call recording inbox job enqueue', error);
  }
};

export default defineLogicFunction({
  universalIdentifier:
    POST_CALL_RECORDING_TO_INBOX_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'post-call-recording-to-inbox',
  description:
    'When a call recording gets its summary, enqueues the job that posts its messages in the inbox of each workspace member of the meeting: a one-time message for members without recaps, and a recap for members who asked for one. When Follow-up actions is on, recaps end on the follow-up actions planned for the member, to approve, edit or discard.',
  handler: postCallRecordingToInboxHandler,
  databaseEventTriggerSettings: {
    eventName: `${CALL_RECORDING_OBJECT_NAME}.updated`,
    updatedFields: [SUMMARY_FIELD_NAME],
  },
});
