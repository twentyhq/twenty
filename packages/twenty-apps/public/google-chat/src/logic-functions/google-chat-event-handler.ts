import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';
import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_ASSISTANT_AGENT_BUDGET_SECONDS } from 'src/logic-functions/constants/google-chat-assistant-agent-budget-seconds';
import { GOOGLE_CHAT_ASSISTANT_DELIVERY_BUDGET_SECONDS } from 'src/logic-functions/constants/google-chat-assistant-delivery-budget-seconds';
import { GOOGLE_CHAT_ASSISTANT_HELP_TEXT } from 'src/logic-functions/constants/google-chat-assistant-help-text';
import { GOOGLE_CHAT_ASSISTANT_REQUEST_TIMEOUT_SECONDS } from 'src/logic-functions/constants/google-chat-assistant-request-timeout-seconds';
import { GOOGLE_CHAT_ASSISTANT_UNSUPPORTED_MESSAGE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-unsupported-message-text';
import { GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT } from 'src/logic-functions/constants/google-chat-connect-code-invalid-text';
import { GOOGLE_CHAT_DOMAIN_CONFLICT_TEXT } from 'src/logic-functions/constants/google-chat-domain-conflict-text';
import { GOOGLE_CHAT_DOMAIN_CONNECTED_TEXT } from 'src/logic-functions/constants/google-chat-domain-connected-text';
import { GOOGLE_CHAT_NO_MATCHING_MEMBER_TEXT } from 'src/logic-functions/constants/google-chat-no-matching-member-text';
import { type GoogleChatEventHandlerResult } from 'src/logic-functions/types/google-chat-event-handler-result.type';
import { type GoogleChatEventsDispatchPayload } from 'src/logic-functions/types/google-chat-events-dispatch-payload.type';
import { answerGoogleChatAssistantRequest } from 'src/logic-functions/utils/answer-google-chat-assistant-request';
import { buildGoogleChatStoppedStreamKvKey } from 'src/logic-functions/utils/build-google-chat-stopped-stream-kv-key';
import { connectGoogleChatDomain } from 'src/logic-functions/utils/connect-google-chat-domain';
import { forgetGoogleChatSpace } from 'src/logic-functions/utils/forget-google-chat-space';
import { getGoogleChatAccessTokenOrThrow } from 'src/logic-functions/utils/get-google-chat-access-token-or-throw';
import { getGoogleChatCredentialsOrThrow } from 'src/logic-functions/utils/get-google-chat-credentials-or-throw';
import { isGoogleChatHelpRequest } from 'src/logic-functions/utils/is-google-chat-help-request';
import { parseGoogleChatEvent } from 'src/logic-functions/utils/parse-google-chat-event';
import { previewGoogleChatRecordLink } from 'src/logic-functions/utils/preview-google-chat-record-link';
import { rememberGoogleChatSpace } from 'src/logic-functions/utils/remember-google-chat-space';
import { resolveGoogleChatSenderWorkspaceMemberId } from 'src/logic-functions/utils/resolve-google-chat-sender-workspace-member-id';
import { sendGoogleChatMessage } from 'src/logic-functions/utils/send-google-chat-message';

const CONNECT_OUTCOMES = {
  CONNECTED: {
    outcome: 'DOMAIN_CONNECTED',
    text: GOOGLE_CHAT_DOMAIN_CONNECTED_TEXT,
  },
  CONFLICT: {
    outcome: 'DOMAIN_CONFLICT',
    text: GOOGLE_CHAT_DOMAIN_CONFLICT_TEXT,
  },
  INVALID_CODE: {
    outcome: 'CONNECT_CODE_INVALID',
    text: GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT,
  },
} as const;

export const googleChatEventHandler = async (
  payload: GoogleChatEventsDispatchPayload,
): Promise<GoogleChatEventHandlerResult> => {
  const startedAtMs = Date.now();
  const event = parseGoogleChatEvent(payload.event);

  if (!isDefined(event)) {
    return { outcome: 'SKIPPED' };
  }

  if (event.kind === 'REMOVED_FROM_SPACE') {
    await forgetGoogleChatSpace(event.spaceName);

    return { outcome: 'SPACE_FORGOTTEN' };
  }

  if (event.kind === 'STREAM_STOPPED') {
    // The run that streams the reply holds the token to end it, so it is told rather than overruled
    await kv.set(
      buildGoogleChatStoppedStreamKvKey(event.streamMessageName),
      true,
    );

    return { outcome: 'STOP_REQUESTED' };
  }

  const { sender, replyTarget } = event;

  if (!event.isDirectMessage && isNonEmptyString(sender.domainId)) {
    await rememberGoogleChatSpace({
      spaceName: replyTarget.spaceName,
      displayName: event.spaceDisplayName,
      domainId: sender.domainId,
    }).catch((error: unknown) =>
      console.warn('[google-chat] could not remember the space', error),
    );
  }

  if (event.kind === 'MESSAGE' && isDefined(event.linkPreviewUrl)) {
    const isPreviewed = await previewGoogleChatRecordLink({
      client: new CoreApiClient({ runAs: 'application' }),
      sender,
      replyTarget,
      messageName: event.messageName,
      url: event.linkPreviewUrl,
    });

    return { outcome: isPreviewed ? 'LINK_PREVIEWED' : 'SKIPPED' };
  }

  const accessToken = await getGoogleChatAccessTokenOrThrow(
    getGoogleChatCredentialsOrThrow(),
  );
  const reply = (text: string) =>
    sendGoogleChatMessage({ accessToken, replyTarget, text });

  if (isNonEmptyString(payload.connectCode)) {
    const { outcome, text } =
      CONNECT_OUTCOMES[
        await connectGoogleChatDomain({
          sender,
          connectCode: payload.connectCode,
        })
      ];

    await reply(text);

    return { outcome };
  }

  if (event.kind === 'ADDED_TO_SPACE') {
    // In a space the app is added by the mention it is about to answer, so a welcome would only be noise
    if (!event.isDirectMessage) {
      return { outcome: 'SKIPPED' };
    }

    await reply(GOOGLE_CHAT_ASSISTANT_HELP_TEXT);

    return { outcome: 'WELCOMED' };
  }

  if (!isNonEmptyString(event.text) && isNonEmptyArray(event.attachments)) {
    await reply(GOOGLE_CHAT_ASSISTANT_UNSUPPORTED_MESSAGE_TEXT);

    return { outcome: 'UNSUPPORTED_MESSAGE' };
  }

  if (!isNonEmptyString(event.text) || isGoogleChatHelpRequest(event.text)) {
    await reply(GOOGLE_CHAT_ASSISTANT_HELP_TEXT);

    return { outcome: 'HELPED' };
  }

  const client = new CoreApiClient({ runAs: 'application' });
  const workspaceMemberId = await resolveGoogleChatSenderWorkspaceMemberId({
    client,
    sender,
  });

  if (!isDefined(workspaceMemberId)) {
    await reply(GOOGLE_CHAT_NO_MATCHING_MEMBER_TEXT);

    return { outcome: 'NO_MATCHING_MEMBER' };
  }

  const outcome = await answerGoogleChatAssistantRequest({
    client,
    accessToken,
    replyTarget,
    messageName: event.messageName,
    isDirectMessage: event.isDirectMessage,
    googleChatUserId: sender.googleChatUserId,
    workspaceMemberId,
    requestText: event.text,
    attachments: event.attachments,
    agentDeadlineAtMs:
      startedAtMs + GOOGLE_CHAT_ASSISTANT_AGENT_BUDGET_SECONDS * 1000,
    deliveryDeadlineAtMs:
      startedAtMs + GOOGLE_CHAT_ASSISTANT_DELIVERY_BUDGET_SECONDS * 1000,
  });

  return { outcome };
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-event-handler',
  description:
    'Receives a verified Google Chat event from the events route, in the workspace that connected the organization of its sender. Connects the organization when the message holds a valid connect code, welcomes a member who opens a direct message, forgets a space the app was removed from, answers a link to a person, company or opportunity of the workspace pasted in a space by a matched member with a card that opens the record and shows none of its fields, and otherwise matches the sender to a workspace member by email, records the message as a Google Chat Assistant Request, once per message, runs the Google Chat Assistant agent as that member, with the PDF and image files uploaded with the message, and posts the answer back to the conversation. Messages from senders no member matches are not stored.',
  timeoutSeconds: GOOGLE_CHAT_ASSISTANT_REQUEST_TIMEOUT_SECONDS,
  handler: googleChatEventHandler,
});
