import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import {
  kv,
  Response,
  type ServerRouteResolverResult,
} from 'twenty-sdk/logic-function';
import { getServerRouteUrl, isDefined } from 'twenty-sdk/utils';

import {
  GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT } from 'src/logic-functions/constants/google-chat-connect-code-invalid-text';
import { GOOGLE_CHAT_NOT_CONNECTED_TEXT } from 'src/logic-functions/constants/google-chat-not-connected-text';
import { GOOGLE_CHAT_WORK_ACCOUNT_REQUIRED_TEXT } from 'src/logic-functions/constants/google-chat-work-account-required-text';
import { type GoogleChatEvent } from 'src/logic-functions/types/google-chat-event.type';
import { type GoogleChatEventsDispatchPayload } from 'src/logic-functions/types/google-chat-events-dispatch-payload.type';
import { GoogleChatRequestTokenInvalidError } from 'src/logic-functions/types/google-chat-request-token-invalid-error';
import { buildGoogleChatConnectCodeKvKey } from 'src/logic-functions/utils/build-google-chat-connect-code-kv-key';
import { buildGoogleChatDomainKvKey } from 'src/logic-functions/utils/build-google-chat-domain-kv-key';
import { getGoogleChatCredentials } from 'src/logic-functions/utils/get-google-chat-credentials';
import { parseGoogleChatConnectCode } from 'src/logic-functions/utils/parse-google-chat-connect-code';
import { parseGoogleChatEvent } from 'src/logic-functions/utils/parse-google-chat-event';
import { sendGoogleChatNotice } from 'src/logic-functions/utils/send-google-chat-notice';
import { verifyGoogleChatRequestTokenOrThrow } from 'src/logic-functions/utils/verify-google-chat-request-token-or-throw';

// Google Chat shows "not responding" for any body it does not know, so every outcome answers with an empty one
const acknowledge = () => new Response({});

export const googleChatEventsResolverHandler = async ({
  routePayload,
  verifyRequestToken = verifyGoogleChatRequestTokenOrThrow,
}: {
  routePayload: Pick<RoutePayload<GoogleChatEvent>, 'headers' | 'body'>;
  verifyRequestToken?: typeof verifyGoogleChatRequestTokenOrThrow;
}): Promise<ServerRouteResolverResult> => {
  const credentialsResult = getGoogleChatCredentials();

  if (!credentialsResult.success) {
    return new Response({ error: credentialsResult.error }, { status: 503 });
  }

  const { credentials } = credentialsResult;

  const isVerified = await verifyRequestToken({
    authorizationHeader: routePayload.headers.authorization,
    audience: getServerRouteUrl(
      GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
    ),
    projectNumber: credentials.projectNumber,
  }).then(
    () => true,
    (error: unknown) => {
      if (error instanceof GoogleChatRequestTokenInvalidError) {
        return false;
      }

      throw error;
    },
  );

  if (!isVerified) {
    return new Response({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawEvent = routePayload.body;
  const event = isDefined(rawEvent)
    ? parseGoogleChatEvent(rawEvent)
    : undefined;

  if (!isDefined(rawEvent) || !isDefined(event)) {
    return acknowledge();
  }

  const { sender, replyTarget } = event;
  const sendNotice = (text: string) =>
    sendGoogleChatNotice({ credentials, replyTarget, text });

  const dispatchTo = ({
    workspaceId,
    connectCode,
  }: {
    workspaceId: string;
    connectCode?: string;
  }): ServerRouteResolverResult => {
    // Built outside the return so it type-checks against SDK versions that predate `acknowledgement`
    const dispatchResult = {
      workspaceId,
      targetLogicFunctionUniversalIdentifier:
        GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER,
      payload: {
        event: rawEvent,
        connectCode,
      } satisfies GoogleChatEventsDispatchPayload,
      acknowledgement: acknowledge(),
    };

    return dispatchResult;
  };

  if (!isNonEmptyString(sender.domainId)) {
    if (event.kind === 'MESSAGE') {
      await sendNotice(GOOGLE_CHAT_WORK_ACCOUNT_REQUIRED_TEXT);
    }

    return acknowledge();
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
      await sendNotice(GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT);

      return acknowledge();
    }

    return dispatchTo({ workspaceId: connectingWorkspaceId, connectCode });
  }

  const workspaceId = await kv.get<string>(
    buildGoogleChatDomainKvKey(sender.domainId),
    { scope: 'SERVER' },
  );

  if (!isNonEmptyString(workspaceId)) {
    if (event.kind === 'MESSAGE') {
      await sendNotice(GOOGLE_CHAT_NOT_CONNECTED_TEXT);
    }

    return acknowledge();
  }

  return dispatchTo({ workspaceId });
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-events-resolver',
  description:
    'Receives Google Chat app events, verifies the Google-signed token, and routes messages to the workspace that connected the Google Workspace organization of their sender. A direct message holding a connect code is routed to the workspace that created the code. Senders of an organization no workspace connected get a fixed reply and nothing is stored.',
  timeoutSeconds: 25,
  handler: (routePayload: RoutePayload<GoogleChatEvent>) =>
    googleChatEventsResolverHandler({ routePayload }),
  serverRouteTriggerSettings: {
    httpMethods: ['POST'],
    forwardedRequestHeaders: ['authorization'],
  },
});
