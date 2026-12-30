import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { kv, Response } from 'twenty-sdk/logic-function';
import { getServerRouteUrl, isDefined } from 'twenty-sdk/utils';

import {
  GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT } from 'src/logic-functions/constants/google-chat-connect-code-invalid-text';
import { GOOGLE_CHAT_NOT_CONNECTED_TEXT } from 'src/logic-functions/constants/google-chat-not-connected-text';
import { GOOGLE_CHAT_WORK_ACCOUNT_REQUIRED_TEXT } from 'src/logic-functions/constants/google-chat-work-account-required-text';
import { type GoogleChatEvent } from 'src/logic-functions/types/google-chat-event.type';
import { type GoogleChatEventsResolverResult } from 'src/logic-functions/types/google-chat-events-resolver-result.type';
import { GoogleChatRequestTokenInvalidError } from 'src/logic-functions/types/google-chat-request-token-invalid-error';
import { buildGoogleChatConnectCodeKvKey } from 'src/logic-functions/utils/build-google-chat-connect-code-kv-key';
import { buildGoogleChatDomainKvKey } from 'src/logic-functions/utils/build-google-chat-domain-kv-key';
import { getGoogleChatCredentials } from 'src/logic-functions/utils/get-google-chat-credentials';
import { parseGoogleChatConnectCode } from 'src/logic-functions/utils/parse-google-chat-connect-code';
import { parseGoogleChatEvent } from 'src/logic-functions/utils/parse-google-chat-event';
import { sendGoogleChatNotice } from 'src/logic-functions/utils/send-google-chat-notice';
import { verifyGoogleChatRequestTokenOrThrow } from 'src/logic-functions/utils/verify-google-chat-request-token-or-throw';

const acknowledge = () => new Response({});

// Google Chat gives up on an event after 30 seconds
const TIMEOUT_SECONDS = 25;
const ACKNOWLEDGE_MARGIN_SECONDS = 5;

export const googleChatEventsResolverHandler = async (
  routePayload: Pick<RoutePayload<GoogleChatEvent>, 'headers' | 'body'>,
): Promise<GoogleChatEventsResolverResult> => {
  const noticeDeadlineAtMs =
    Date.now() + (TIMEOUT_SECONDS - ACKNOWLEDGE_MARGIN_SECONDS) * 1000;
  const credentialsResult = getGoogleChatCredentials();

  if (!credentialsResult.success) {
    return new Response({ error: credentialsResult.error }, { status: 503 });
  }

  const { credentials } = credentialsResult;

  try {
    await verifyGoogleChatRequestTokenOrThrow({
      authorizationHeader: routePayload.headers.authorization,
      audience: getServerRouteUrl(
        GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
      ),
      projectNumber: credentials.projectNumber,
    });
  } catch (error) {
    if (!(error instanceof GoogleChatRequestTokenInvalidError)) {
      throw error;
    }

    console.warn('[google-chat] rejected an event', error.message);

    return new Response({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawEvent = routePayload.body;

  if (!isDefined(rawEvent)) {
    return acknowledge();
  }

  const event = parseGoogleChatEvent(rawEvent);

  if (!isDefined(event)) {
    return acknowledge();
  }

  const { sender } = event;

  const acknowledgeWithNotice = async (text: string) => {
    // A pasted link is not addressed to the app, so it gets no notice
    if (event.kind === 'MESSAGE' && !isDefined(event.linkPreviewUrl)) {
      await sendGoogleChatNotice({
        credentials,
        replyTarget: event.replyTarget,
        text,
        deadlineAtMs: noticeDeadlineAtMs,
      });
    }

    return acknowledge();
  };

  const dispatchTo = ({
    workspaceId,
    connectCode,
  }: {
    workspaceId: string;
    connectCode?: string;
  }): GoogleChatEventsResolverResult => ({
    workspaceId,
    targetLogicFunctionUniversalIdentifier:
      GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER,
    payload: { event: rawEvent, connectCode },
    response: acknowledge(),
  });

  if (!isNonEmptyString(sender.domainId)) {
    return acknowledgeWithNotice(GOOGLE_CHAT_WORK_ACCOUNT_REQUIRED_TEXT);
  }

  const connectCode =
    event.kind === 'MESSAGE' && event.isDirectMessage
      ? parseGoogleChatConnectCode(event.text)
      : undefined;

  if (isDefined(connectCode)) {
    const connectingWorkspaceId = await kv.get<string>(
      buildGoogleChatConnectCodeKvKey(connectCode),
      { scope: 'SERVER' },
    );

    if (!isNonEmptyString(connectingWorkspaceId)) {
      return acknowledgeWithNotice(GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT);
    }

    return dispatchTo({ workspaceId: connectingWorkspaceId, connectCode });
  }

  const workspaceId = await kv.get<string>(
    buildGoogleChatDomainKvKey(sender.domainId),
    { scope: 'SERVER' },
  );

  if (!isNonEmptyString(workspaceId)) {
    return acknowledgeWithNotice(GOOGLE_CHAT_NOT_CONNECTED_TEXT);
  }

  return dispatchTo({ workspaceId });
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-events-resolver',
  description:
    'Receives Google Chat app events, verifies the Google-signed token, and routes messages to the workspace that connected the Google Workspace organization of their sender. A direct message holding a connect code is routed to the workspace that created the code. Senders of an organization no workspace connected get a fixed reply and nothing is stored.',
  timeoutSeconds: TIMEOUT_SECONDS,
  handler: googleChatEventsResolverHandler,
  serverRouteTriggerSettings: {
    httpMethods: ['POST'],
    forwardedRequestHeaders: ['authorization'],
  },
});
