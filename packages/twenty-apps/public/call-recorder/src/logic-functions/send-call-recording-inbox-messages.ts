import { isUndefined } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';

import { SEND_CALL_RECORDING_INBOX_MESSAGES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { POST_CALL_RECORDING_TO_INBOX_TIMEOUT_SECONDS } from 'src/logic-functions/constants/post-call-recording-to-inbox-timeout-seconds';
import { postCallRecordingToInbox } from 'src/logic-functions/flows/post-call-recording-to-inbox.util';
import { asRecord } from 'src/logic-functions/utils/as-record.util';
import { buildRetryableStepFailure } from 'src/logic-functions/utils/build-step-failure.util';
import { createCoreApiClientRunningAsApplication } from 'src/logic-functions/utils/create-core-api-client-running-as-application.util';
import { getString } from 'src/logic-functions/utils/get-string.util';

export const sendCallRecordingInboxMessagesHandler = async (
  payload: unknown,
): Promise<object> => {
  const callRecordingId = getString(asRecord(payload)?.callRecordingId);

  if (isUndefined(callRecordingId)) {
    return { outcome: 'nothing-selected' };
  }

  try {
    const result = await postCallRecordingToInbox({
      client: createCoreApiClientRunningAsApplication(),
      callRecordingId,
    });

    return { callRecordingId, ...result };
  } catch (error) {
    throw buildRetryableStepFailure('call recording inbox message', error);
  }
};

export default defineLogicFunction({
  universalIdentifier:
    SEND_CALL_RECORDING_INBOX_MESSAGES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'send-call-recording-inbox-messages',
  description:
    "Sends the inbox messages of one call recording as an enqueued job, so they go out with the app's access whoever saved the summary: a one-time message for members without recaps, and a recap linked to the meeting's people, companies and opportunities for members who asked for one. Skips meetings that ended more than a day ago.",
  timeoutSeconds: POST_CALL_RECORDING_TO_INBOX_TIMEOUT_SECONDS,
  handler: sendCallRecordingInboxMessagesHandler,
});
