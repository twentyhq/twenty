import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { runAgent } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_ASSISTANT_AGENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GoogleChatAssistantDeadlineError } from 'src/logic-functions/types/google-chat-assistant-deadline-error';
import { GoogleChatAssistantEmptyResponseError } from 'src/logic-functions/types/google-chat-assistant-empty-response-error';
import { type GoogleChatAssistantTurn } from 'src/logic-functions/types/google-chat-assistant-turn.type';
import { type GoogleChatImportedAttachments } from 'src/logic-functions/types/google-chat-imported-attachments.type';
import { buildGoogleChatAssistantInstructions } from 'src/logic-functions/utils/build-google-chat-assistant-instructions';
import { buildGoogleChatAssistantRequestName } from 'src/logic-functions/utils/build-google-chat-assistant-request-name';
import { raceAgainstTimeoutOrThrow } from 'src/logic-functions/utils/race-against-timeout-or-throw';

const hasResponseText = (result: object): result is { response: string } =>
  'response' in result && isString(result.response);

export const runGoogleChatAssistantAgentOrThrow = async ({
  requestId,
  requestText,
  importedAttachments,
  history,
  workspaceMemberId,
  workspaceBaseUrl,
  deadlineAtMs,
}: {
  requestId: string;
  requestText: string;
  importedAttachments: GoogleChatImportedAttachments;
  history: GoogleChatAssistantTurn[];
  workspaceMemberId: string;
  workspaceBaseUrl: string | undefined;
  deadlineAtMs: number;
}): Promise<string> => {
  const remainingMs = deadlineAtMs - Date.now();

  if (remainingMs <= 0) {
    throw new Error('Google Chat deadline passed before the agent could start');
  }

  const agentResult = await raceAgainstTimeoutOrThrow({
    promise: runAgent({
      agentUniversalIdentifier:
        GOOGLE_CHAT_ASSISTANT_AGENT_UNIVERSAL_IDENTIFIER,
      runAsWorkspaceMemberId: workspaceMemberId,
      thread: {
        key: requestId,
        title: buildGoogleChatAssistantRequestName(requestText),
      },
      input: isNonEmptyArray(importedAttachments.attachments)
        ? [
            {
              role: 'user',
              content: requestText,
              attachments: importedAttachments.attachments,
            },
          ]
        : requestText,
      additionalInstructions: buildGoogleChatAssistantInstructions({
        history,
        importedAttachments,
        workspaceMemberId,
        workspaceBaseUrl,
        timeoutSeconds: Math.ceil(remainingMs / 1000),
      }),
    }),
    timeoutMs: remainingMs,
    timeoutError: new GoogleChatAssistantDeadlineError(
      'Agent did not answer before the Google Chat deadline',
    ),
  });

  if (!agentResult.success || !isDefined(agentResult.result)) {
    throw new Error(agentResult.error ?? 'Agent run failed');
  }

  const responseText = hasResponseText(agentResult.result)
    ? agentResult.result.response.trim()
    : '';

  if (!isNonEmptyString(responseText)) {
    throw new GoogleChatAssistantEmptyResponseError(
      'Agent returned an empty response',
    );
  }

  return responseText;
};
