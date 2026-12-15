import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';

import { GOOGLE_CHAT_LATE_ANSWER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_LATE_ANSWER_DELIVERY_BUDGET_SECONDS } from 'src/logic-functions/constants/google-chat-late-answer-delivery-budget-seconds';
import { GOOGLE_CHAT_LATE_ANSWER_TIMEOUT_SECONDS } from 'src/logic-functions/constants/google-chat-late-answer-timeout-seconds';
import { claimLateGoogleChatAssistantRequest } from 'src/logic-functions/data/claim-late-google-chat-assistant-request';
import { GoogleChatAssistantDeadlineError } from 'src/logic-functions/types/google-chat-assistant-deadline-error';
import { type GoogleChatLateAnswerPayload } from 'src/logic-functions/types/google-chat-late-answer-payload.type';
import { deliverGoogleChatAssistantAnswer } from 'src/logic-functions/utils/deliver-google-chat-assistant-answer';
import { enqueueGoogleChatLateAnswer } from 'src/logic-functions/utils/enqueue-google-chat-late-answer';
import { failGoogleChatAssistantRequest } from 'src/logic-functions/utils/fail-google-chat-assistant-request';
import { fetchWorkspaceBaseUrl } from 'src/logic-functions/utils/fetch-workspace-base-url';
import { getGoogleChatAccessTokenOrThrow } from 'src/logic-functions/utils/get-google-chat-access-token-or-throw';
import { getGoogleChatCredentialsOrThrow } from 'src/logic-functions/utils/get-google-chat-credentials-or-throw';
import { readGoogleChatAssistantRunOutcome } from 'src/logic-functions/utils/read-google-chat-assistant-run-outcome';

export const googleChatLateAnswerHandler = async (
  payload: GoogleChatLateAnswerPayload,
): Promise<{
  outcome: 'ANSWERED' | 'FAILED' | 'STILL_RUNNING' | 'SKIPPED';
}> => {
  const deliveryDeadlineAtMs =
    Date.now() + GOOGLE_CHAT_LATE_ANSWER_DELIVERY_BUDGET_SECONDS * 1000;
  const { requestId, replyTarget, giveUpAtMilliseconds } = payload;
  const runOutcome = await readGoogleChatAssistantRunOutcome(requestId);

  if (runOutcome.status === 'RUNNING' && Date.now() < giveUpAtMilliseconds) {
    await enqueueGoogleChatLateAnswer(payload);

    return { outcome: 'STILL_RUNNING' };
  }

  // Read before the claim, so a refused token leaves the request for another run to pick up
  const accessToken = await getGoogleChatAccessTokenOrThrow(
    getGoogleChatCredentialsOrThrow(),
  );
  const client = new CoreApiClient({ runAs: 'application' });

  if (!(await claimLateGoogleChatAssistantRequest({ client, id: requestId }))) {
    return { outcome: 'SKIPPED' };
  }

  // Sent as a new message, which notifies the member, where an edit of the placeholder would not
  const request = {
    client,
    requestId,
    reply: { accessToken, replyTarget, placeholderMessageName: undefined },
  };

  if (runOutcome.status !== 'COMPLETED') {
    await failGoogleChatAssistantRequest({
      ...request,
      error:
        runOutcome.status === 'FAILED'
          ? new Error(runOutcome.errorMessage)
          : new GoogleChatAssistantDeadlineError(
              'Agent run had no outcome when the wait for it ended',
            ),
    });

    return { outcome: 'FAILED' };
  }

  try {
    await deliverGoogleChatAssistantAnswer({
      ...request,
      responseText: runOutcome.responseText,
      workspaceBaseUrl: await fetchWorkspaceBaseUrl(),
      deadlineAtMs: deliveryDeadlineAtMs,
    });

    return { outcome: 'ANSWERED' };
  } catch (error) {
    await failGoogleChatAssistantRequest({ ...request, error });

    return { outcome: 'FAILED' };
  }
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_LATE_ANSWER_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-late-answer',
  description:
    'Checks on an agent run that outlasted the event handler. Sends its answer or its failure to the Google Chat conversation once the run has ended, and otherwise schedules itself again until the wait runs out.',
  timeoutSeconds: GOOGLE_CHAT_LATE_ANSWER_TIMEOUT_SECONDS,
  handler: googleChatLateAnswerHandler,
});
