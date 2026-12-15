import { enqueueJobs } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_LATE_ANSWER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_LATE_ANSWER_CHECK_DELAY_MS } from 'src/logic-functions/constants/google-chat-late-answer-check-delay-ms';
import { type GoogleChatLateAnswerPayload } from 'src/logic-functions/types/google-chat-late-answer-payload.type';

export const enqueueGoogleChatLateAnswer = async (
  payload: GoogleChatLateAnswerPayload,
): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      GOOGLE_CHAT_LATE_ANSWER_UNIVERSAL_IDENTIFIER,
    jobs: [{ payload }],
    delayMs: GOOGLE_CHAT_LATE_ANSWER_CHECK_DELAY_MS,
  });
};
