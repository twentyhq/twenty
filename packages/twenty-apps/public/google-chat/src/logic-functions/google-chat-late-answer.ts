import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';

import { GOOGLE_CHAT_LATE_ANSWER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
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

const TIMEOUT_SECONDS = 60;
const DELIVERY_BUDGET_SECONDS = 40;

const claimEndedRun = async ({
  client,
  requestId,
  giveUpAtMilliseconds,
}: Pick<GoogleChatLateAnswerPayload, 'requestId' | 'giveUpAtMilliseconds'> & {
  client: CoreApiClient;
}) => {
  const runOutcome = await readGoogleChatAssistantRunOutcome(requestId);

  if (runOutcome.status === 'RUNNING' && Date.now() < giveUpAtMilliseconds) {
    return { status: 'STILL_RUNNING' } as const;
  }

  const accessToken = await getGoogleChatAccessTokenOrThrow(
    getGoogleChatCredentialsOrThrow(),
  );

  if (!(await claimLateGoogleChatAssistantRequest({ client, id: requestId }))) {
    return { status: 'SKIPPED' } as const;
  }

  return { status: 'CLAIMED', runOutcome, accessToken } as const;
};

export const googleChatLateAnswerHandler = async (
  payload: GoogleChatLateAnswerPayload,
): Promise<{
  outcome: 'ANSWERED' | 'FAILED' | 'STILL_RUNNING' | 'SKIPPED';
}> => {
  const deliveryDeadlineAtMs = Date.now() + DELIVERY_BUDGET_SECONDS * 1000;
  const { requestId, replyTarget, giveUpAtMilliseconds } = payload;
  const client = new CoreApiClient({ runAs: 'application' });

  // A failed job is not retried, so a check that fails up to the claim is scheduled again like a run still in progress
  const endedRun = await claimEndedRun({
    client,
    requestId,
    giveUpAtMilliseconds,
  }).catch((error: unknown) => {
    if (Date.now() >= giveUpAtMilliseconds) {
      throw error;
    }

    console.warn('[google-chat] late answer check failed', error);

    return { status: 'STILL_RUNNING' } as const;
  });

  if (endedRun.status === 'STILL_RUNNING') {
    await enqueueGoogleChatLateAnswer(payload);

    return { outcome: 'STILL_RUNNING' };
  }

  if (endedRun.status === 'SKIPPED') {
    return { outcome: 'SKIPPED' };
  }

  const { runOutcome, accessToken } = endedRun;

  const request = {
    client,
    requestId,
    reply: {
      accessToken,
      replyTarget,
      placeholderMessageName: undefined,
      streamMessage: undefined,
    },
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
  timeoutSeconds: TIMEOUT_SECONDS,
  handler: googleChatLateAnswerHandler,
});
