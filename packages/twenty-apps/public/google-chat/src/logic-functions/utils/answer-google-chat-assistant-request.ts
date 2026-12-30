import { type CoreApiClient } from 'twenty-client-sdk/core';

import { claimGoogleChatAssistantRequest } from 'src/logic-functions/data/claim-google-chat-assistant-request';
import { findGoogleChatAssistantHistory } from 'src/logic-functions/data/find-google-chat-assistant-history';
import { GoogleChatAssistantDeadlineError } from 'src/logic-functions/types/google-chat-assistant-deadline-error';
import { GoogleChatAssistantStoppedError } from 'src/logic-functions/types/google-chat-assistant-stopped-error';
import { type GoogleChatInboundAttachment } from 'src/logic-functions/types/google-chat-inbound-attachment.type';
import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { deliverGoogleChatAssistantAnswer } from 'src/logic-functions/utils/deliver-google-chat-assistant-answer';
import { failGoogleChatAssistantRequest } from 'src/logic-functions/utils/fail-google-chat-assistant-request';
import { fetchWorkspaceBaseUrl } from 'src/logic-functions/utils/fetch-workspace-base-url';
import { importGoogleChatAttachmentsAndReport } from 'src/logic-functions/utils/import-google-chat-attachments-and-report';
import { keepWaitingForGoogleChatAssistantAnswer } from 'src/logic-functions/utils/keep-waiting-for-google-chat-assistant-answer';
import { openGoogleChatAssistantReply } from 'src/logic-functions/utils/open-google-chat-assistant-reply';
import { recordGoogleChatAssistantRequestOrThrow } from 'src/logic-functions/utils/record-google-chat-assistant-request-or-throw';
import { runGoogleChatAssistantAgentOrThrow } from 'src/logic-functions/utils/run-google-chat-assistant-agent-or-throw';
import { startGoogleChatAssistantStatusUpdates } from 'src/logic-functions/utils/start-google-chat-assistant-status-updates';

export const answerGoogleChatAssistantRequest = async ({
  client,
  accessToken,
  replyTarget,
  messageName,
  isDirectMessage,
  googleChatUserId,
  workspaceMemberId,
  requestText,
  attachments,
  agentDeadlineAtMs,
  deliveryDeadlineAtMs,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  messageName: string;
  isDirectMessage: boolean;
  googleChatUserId: string;
  workspaceMemberId: string;
  requestText: string;
  attachments: GoogleChatInboundAttachment[];
  agentDeadlineAtMs: number;
  deliveryDeadlineAtMs: number;
}): Promise<'ANSWERED' | 'FAILED' | 'STILL_RUNNING' | 'SKIPPED'> => {
  const googleChatSpaceName = replyTarget.spaceName;
  const requestId = await recordGoogleChatAssistantRequestOrThrow({
    client,
    googleChatSpaceName,
    googleChatMessageName: messageName,
    googleChatUserId,
    workspaceMemberId,
    requestText,
  });

  const isClaimed = await claimGoogleChatAssistantRequest({
    client,
    id: requestId,
  });

  if (!isClaimed) {
    return 'SKIPPED';
  }

  const importedAttachments = await importGoogleChatAttachmentsAndReport({
    accessToken,
    replyTarget,
    attachments,
    deadlineAtMs: agentDeadlineAtMs,
  });
  const reply = await openGoogleChatAssistantReply({
    accessToken,
    replyTarget,
    messageName,
    isDirectMessage,
  });
  const request = { client, requestId, reply };

  try {
    const [history, workspaceBaseUrl] = await Promise.all([
      findGoogleChatAssistantHistory({
        client,
        googleChatSpaceName,
        workspaceMemberId,
      }).catch((error: unknown) => {
        console.warn('[google-chat] could not load the chat history', error);

        return [];
      }),
      fetchWorkspaceBaseUrl(),
    ]);

    let rejectWhenStopped: (error: Error) => void = () => undefined;
    const stoppedByMember = new Promise<never>((_, reject) => {
      rejectWhenStopped = reject;
    });
    const stopStatusUpdates = startGoogleChatAssistantStatusUpdates({
      reply,
      requestId,
      onStopRequested: () =>
        rejectWhenStopped(
          new GoogleChatAssistantStoppedError('Stopped in Google Chat'),
        ),
    });
    const agentRun = runGoogleChatAssistantAgentOrThrow({
      requestId,
      requestText,
      importedAttachments,
      history,
      workspaceMemberId,
      workspaceBaseUrl,
      deadlineAtMs: agentDeadlineAtMs,
    });
    // The app has no way to stop the run itself, so a stopped run is left to end unheard
    const responseText = await Promise.race([
      agentRun,
      stoppedByMember,
    ]).finally(stopStatusUpdates);

    await deliverGoogleChatAssistantAnswer({
      ...request,
      responseText,
      workspaceBaseUrl,
      deadlineAtMs: deliveryDeadlineAtMs,
    });

    return 'ANSWERED';
  } catch (error) {
    if (
      error instanceof GoogleChatAssistantDeadlineError &&
      (await keepWaitingForGoogleChatAssistantAnswer(request))
    ) {
      return 'STILL_RUNNING';
    }

    await failGoogleChatAssistantRequest({ ...request, error });

    return 'FAILED';
  }
};
