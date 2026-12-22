import { getServerRouteUrl } from 'twenty-sdk/utils';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createGoogleChatRequestTokenSigner } from 'src/__tests__/utils/create-google-chat-request-token-signer';
import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { createServiceAccountKey } from 'src/__tests__/utils/create-service-account-key';
import {
  buildDirectMessageEvent,
  buildLinkPreviewEvent,
  buildMentionEvent,
  buildRemovedFromSpaceEvent,
} from 'src/__tests__/utils/google-chat-event-fixtures';
import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import {
  GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT } from 'src/logic-functions/constants/google-chat-connect-code-invalid-text';
import { GOOGLE_CHAT_DOMAIN_CONNECTED_TEXT } from 'src/logic-functions/constants/google-chat-domain-connected-text';
import { GOOGLE_CHAT_NOT_CONNECTED_TEXT } from 'src/logic-functions/constants/google-chat-not-connected-text';
import { GOOGLE_CHAT_WORK_ACCOUNT_REQUIRED_TEXT } from 'src/logic-functions/constants/google-chat-work-account-required-text';
import { googleChatEventHandler } from 'src/logic-functions/google-chat-event-handler';
import { googleChatEventsResolverHandler } from 'src/logic-functions/google-chat-events-resolver';
import { type GoogleChatEvent } from 'src/logic-functions/types/google-chat-event.type';
import { buildGoogleChatRequestTokenEmail } from 'src/logic-functions/utils/build-google-chat-request-token-email';
import { createGoogleChatConnectCode } from 'src/logic-functions/utils/create-google-chat-connect-code';

type KvFake = ReturnType<typeof createKvFake>;

type Holder = {
  kv?: KvFake['kv'];
};

const holder = vi.hoisted((): Holder => ({}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  kv: new Proxy(
    {},
    {
      get: (_target, property) => Reflect.get(holder.kv ?? {}, property),
    },
  ),
}));

const PROJECT_NUMBER = '1034227096221';

describe('Google Chat events', () => {
  let kvFake: KvFake;
  let apiCalls: ReturnType<typeof stubGoogleChatApi>;
  let serviceAccountKeyJson: string;
  let requestTokenSigner: Awaited<
    ReturnType<typeof createGoogleChatRequestTokenSigner>
  >;

  const receive = async ({
    event,
    tokenEmail = buildGoogleChatRequestTokenEmail(PROJECT_NUMBER),
  }: {
    event: GoogleChatEvent;
    tokenEmail?: string;
  }) => {
    const requestToken = await requestTokenSigner.signRequestToken({
      audience: getServerRouteUrl(
        GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
      ),
      email: tokenEmail,
    });

    return googleChatEventsResolverHandler({
      headers: { authorization: `Bearer ${requestToken}` },
      body: event,
    });
  };

  const deliver = async (event: GoogleChatEvent) => {
    const result = await receive({ event });

    if (!('workspaceId' in result)) {
      return { result, outcome: undefined };
    }

    kvFake.actAsWorkspace(result.workspaceId);

    const { outcome } = await googleChatEventHandler(result.payload);

    return { result, outcome };
  };

  const connectDomain = async (workspaceId = 'workspace-1') => {
    kvFake.actAsWorkspace(workspaceId);

    const { code } = await createGoogleChatConnectCode();

    return deliver(buildDirectMessageEvent({ text: `connect ${code}` }));
  };

  const sentTexts = () => apiCalls.map((call) => call.body.text);

  beforeAll(async () => {
    serviceAccountKeyJson = (await createServiceAccountKey()).json;
    requestTokenSigner = await createGoogleChatRequestTokenSigner();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv('GOOGLE_CHAT_PROJECT_NUMBER', PROJECT_NUMBER);
    vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', serviceAccountKeyJson);
    vi.stubEnv(
      'TWENTY_SERVER_ROUTES_URL',
      'https://twenty.example/webhooks/server',
    );
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    kvFake = createKvFake();
    apiCalls = stubGoogleChatApi({
      googleIdTokenKeys: requestTokenSigner.googleIdTokenKeys,
    });

    holder.kv = kvFake.kv;
  });

  describe('before the events reach a workspace', () => {
    it('answers 503 while the server variables are missing', async () => {
      vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', '');

      expect(
        await receive({ event: buildDirectMessageEvent({ text: 'hello' }) }),
      ).toMatchObject({
        status: 503,
      });
    });

    it('answers 401 to a token Google issued to another account', async () => {
      expect(
        await receive({
          event: buildDirectMessageEvent({ text: 'hello' }),
          tokenEmail: 'someone@gmail.com',
        }),
      ).toMatchObject({ status: 401 });
      expect(apiCalls).toHaveLength(0);
    });

    it('tells a sender of an organization nobody connected how to connect it', async () => {
      const { result } = await deliver(
        buildDirectMessageEvent({ text: 'hello' }),
      );

      expect(result).toMatchObject({ body: {} });
      expect(sentTexts()).toEqual([GOOGLE_CHAT_NOT_CONNECTED_TEXT]);
    });

    it('acknowledges without retrying a rate-limited notice when the access token came late', async () => {
      apiCalls = stubGoogleChatApi({
        googleIdTokenKeys: requestTokenSigner.googleIdTokenKeys,
        nextFailureStatuses: [429],
      });

      const stubbedFetch = globalThis.fetch;
      let nowMs = Date.now();

      vi.spyOn(Date, 'now').mockImplementation(() => nowMs);
      vi.stubGlobal('fetch', (...fetchArguments: Parameters<typeof fetch>) => {
        if (
          new URL(String(fetchArguments[0])).hostname ===
          'oauth2.googleapis.com'
        ) {
          nowMs += 19_000;
        }

        return stubbedFetch(...fetchArguments);
      });

      const { result } = await deliver(
        buildDirectMessageEvent({ text: 'hello' }),
      );

      expect(result).toMatchObject({ body: {} });
      expect(apiCalls).toHaveLength(1);
    });

    it('asks a personal Google account for a work account', async () => {
      await deliver(
        buildDirectMessageEvent({
          text: 'hello',
          user: { domainId: undefined },
        }),
      );

      expect(sentTexts()).toEqual([GOOGLE_CHAT_WORK_ACCOUNT_REQUIRED_TEXT]);
    });

    it('stays silent when a link is pasted by a sender it cannot route', async () => {
      const url = 'https://acme.twenty.example/object/person/1';

      await receive({ event: buildLinkPreviewEvent({ url }) });
      await receive({
        event: buildLinkPreviewEvent({ url, user: { domainId: undefined } }),
      });

      expect(apiCalls).toHaveLength(0);
    });

    it('refuses a connect code no workspace created', async () => {
      await deliver(
        buildDirectMessageEvent({ text: 'connect ABCD-EFGH-JKLM' }),
      );

      expect(sentTexts()).toEqual([GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT]);
    });
  });

  describe('connecting an organization', () => {
    it('connects the organization of whoever sends the code, then routes its messages to that workspace', async () => {
      const { result, outcome } = await connectDomain('workspace-7');

      expect(outcome).toBe('DOMAIN_CONNECTED');
      expect(result).toMatchObject({
        workspaceId: 'workspace-7',
        targetLogicFunctionUniversalIdentifier:
          GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER,
        response: { body: {} },
      });
      expect(sentTexts()).toEqual([GOOGLE_CHAT_DOMAIN_CONNECTED_TEXT]);
      expect(
        await receive({ event: buildDirectMessageEvent({ text: 'hello' }) }),
      ).toMatchObject({
        workspaceId: 'workspace-7',
      });
    });

    it('routes the removal of the app from a space to that workspace without posting', async () => {
      await connectDomain('workspace-7');
      apiCalls.length = 0;

      const { result, outcome } = await deliver(buildRemovedFromSpaceEvent());

      expect(result).toMatchObject({ workspaceId: 'workspace-7' });
      expect(outcome).toBe('SPACE_FORGOTTEN');
      expect(apiCalls).toEqual([]);
    });

    it('reads a connect code only in a direct message', async () => {
      kvFake.actAsWorkspace('workspace-1');

      const { code } = await createGoogleChatConnectCode();

      await deliver(buildMentionEvent(`connect ${code}`));

      expect(sentTexts()).toEqual([GOOGLE_CHAT_NOT_CONNECTED_TEXT]);
    });
  });
});
