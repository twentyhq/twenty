import { getServerRouteUrl } from 'twenty-sdk/utils';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCoreClientFake } from 'src/__tests__/utils/create-core-client-fake';
import { createGoogleChatRequestTokenSigner } from 'src/__tests__/utils/create-google-chat-request-token-signer';
import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { createServiceAccountKey } from 'src/__tests__/utils/create-service-account-key';
import {
  buildAddedToSpaceEvent,
  buildDirectMessageEvent,
  buildMentionEvent,
} from 'src/__tests__/utils/google-chat-event-fixtures';
import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import {
  GOOGLE_CHAT_EVENT_HANDLER_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_EVENTS_RESOLVER_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_ASSISTANT_THINKING_TEXT } from 'src/logic-functions/constants/google-chat-assistant-thinking-text';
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
  coreClient?: ReturnType<typeof createCoreClientFake>['client'];
  runAgent?: (...args: unknown[]) => unknown;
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
  runAgent: (...args: unknown[]) => holder.runAgent?.(...args),
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return holder.coreClient;
  }),
}));

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class {
    query = async () => ({
      currentWorkspace: {
        workspaceUrls: { subdomainUrl: 'https://acme.twenty.example/' },
      },
    });
  },
}));

const MEMBER = { id: 'member-1', userEmail: 'Ada@acme.example' };
const PROJECT_NUMBER = '1034227096221';

describe('Google Chat events', () => {
  let kvFake: KvFake;
  let coreClientFake: ReturnType<typeof createCoreClientFake>;
  let apiCalls: ReturnType<typeof stubGoogleChatApi>;
  let serviceAccountKeyJson: string;
  let requestTokenSigner: Awaited<
    ReturnType<typeof createGoogleChatRequestTokenSigner>
  >;
  const runAgent = vi.fn();

  const receive = async ({
    event,
    tokenEmail = buildGoogleChatRequestTokenEmail(PROJECT_NUMBER),
  }: {
    event: GoogleChatEvent | null;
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
    coreClientFake = createCoreClientFake({ members: [MEMBER] });
    apiCalls = stubGoogleChatApi({
      googleIdTokenKeys: requestTokenSigner.googleIdTokenKeys,
    });
    runAgent.mockReset();
    runAgent.mockResolvedValue({
      success: true,
      result: { response: 'You have 3 open deals.' },
    });

    holder.kv = kvFake.kv;
    holder.coreClient = coreClientFake.client;
    holder.runAgent = runAgent;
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

    it('asks a personal Google account for a work account', async () => {
      await deliver(
        buildDirectMessageEvent({
          text: 'hello',
          user: { domainId: undefined },
        }),
      );

      expect(sentTexts()).toEqual([GOOGLE_CHAT_WORK_ACCOUNT_REQUIRED_TEXT]);
    });

    it('stays silent when a sender of an organization nobody connected adds the app', async () => {
      const { result } = await deliver(
        buildAddedToSpaceEvent('DIRECT_MESSAGE'),
      );

      expect(result).toMatchObject({ body: {} });
      expect(apiCalls).toHaveLength(0);
    });

    it('refuses a connect code no workspace created', async () => {
      await deliver(
        buildDirectMessageEvent({ text: 'connect ABCD-EFGH-JKLM' }),
      );

      expect(sentTexts()).toEqual([GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT]);
    });

    it('acknowledges an event with nothing to answer', async () => {
      expect(await receive({ event: { chat: {} } })).toMatchObject({
        body: {},
      });
      expect(await receive({ event: null })).toMatchObject({ body: {} });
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

    it('reads a connect code only in a direct message', async () => {
      kvFake.actAsWorkspace('workspace-1');

      const { code } = await createGoogleChatConnectCode();

      await deliver(buildMentionEvent(`connect ${code}`));

      expect(sentTexts()).toEqual([GOOGLE_CHAT_NOT_CONNECTED_TEXT]);
    });
  });

  describe('in a connected organization', () => {
    beforeEach(async () => {
      await connectDomain();
      apiCalls.length = 0;
    });

    it('answers a direct message as the member with the same email, replacing the placeholder', async () => {
      const { outcome } = await deliver(
        buildDirectMessageEvent({ text: 'How many open deals?' }),
      );

      expect(outcome).toBe('ANSWERED');
      expect(runAgent).toHaveBeenCalledWith(
        expect.objectContaining({
          runAsWorkspaceMemberId: 'member-1',
          input: 'How many open deals?',
        }),
      );
      expect(apiCalls).toMatchObject([
        {
          httpMethod: 'POST',
          path: 'spaces/5-V3-aAAAAE/messages',
          query: {},
          body: { text: GOOGLE_CHAT_ASSISTANT_THINKING_TEXT },
        },
        {
          httpMethod: 'PATCH',
          path: 'spaces/5-V3-aAAAAE/messages/reply-1',
          query: { updateMask: 'text' },
          body: { text: 'You have 3 open deals.' },
        },
      ]);
      expect(coreClientFake.state.requests).toMatchObject([
        {
          status: 'DONE',
          workspaceMemberId: 'member-1',
          responseText: { markdown: 'You have 3 open deals.' },
        },
      ]);
      expect(coreClientFake.state.links).toMatchObject([
        {
          googleChatUserId: 'users/115509827760933330055',
          workspaceMemberId: 'member-1',
        },
      ]);
    });
  });
});
