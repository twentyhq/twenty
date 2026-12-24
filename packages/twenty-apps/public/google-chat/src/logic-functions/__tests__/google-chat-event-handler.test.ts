import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCoreClientFake } from 'src/__tests__/utils/create-core-client-fake';
import { createGoogleChatRequestTokenSigner } from 'src/__tests__/utils/create-google-chat-request-token-signer';
import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { createServiceAccountKey } from 'src/__tests__/utils/create-service-account-key';
import {
  buildAddedToSpaceEvent,
  buildDirectMessageEvent,
  buildDriveAttachment,
  buildLinkPreviewEvent,
  buildMentionEvent,
  buildStreamStoppedEvent,
  buildUploadedAttachment,
} from 'src/__tests__/utils/google-chat-event-fixtures';
import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_ASSISTANT_HELP_TEXT } from 'src/logic-functions/constants/google-chat-assistant-help-text';
import {
  GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
  GOOGLE_CHAT_ASSISTANT_THINKING_TEXT,
} from 'src/logic-functions/constants/google-chat-assistant-thinking-text';
import { GOOGLE_CHAT_ASSISTANT_STOPPED_TEXT } from 'src/logic-functions/constants/google-chat-assistant-stopped-text';
import { GOOGLE_CHAT_ASSISTANT_UNSUPPORTED_MESSAGE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-unsupported-message-text';
import { GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT } from 'src/logic-functions/constants/google-chat-connect-code-invalid-text';
import { GOOGLE_CHAT_DOMAIN_CONFLICT_TEXT } from 'src/logic-functions/constants/google-chat-domain-conflict-text';
import { GOOGLE_CHAT_DOMAIN_CONNECTED_TEXT } from 'src/logic-functions/constants/google-chat-domain-connected-text';
import { GOOGLE_CHAT_NO_MATCHING_MEMBER_TEXT } from 'src/logic-functions/constants/google-chat-no-matching-member-text';
import { googleChatEventHandler } from 'src/logic-functions/google-chat-event-handler';
import { type GoogleChatEvent } from 'src/logic-functions/types/google-chat-event.type';
import { createGoogleChatConnectCode } from 'src/logic-functions/utils/create-google-chat-connect-code';
import { disconnectGoogleChatDomain } from 'src/logic-functions/utils/disconnect-google-chat-domain';

type KvFake = ReturnType<typeof createKvFake>;

type Holder = {
  kv?: KvFake['kv'];
  coreClient?: ReturnType<typeof createCoreClientFake>['client'];
  runAgent?: (...args: unknown[]) => unknown;
  listConversationMessages?: () => unknown;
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
  listConversationMessages: () => holder.listConversationMessages?.(),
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
    mutation = async () => ({
      createFileUpload: {
        fileId: 'file-1',
        uploadUrl: 'https://files.twenty.example/upload',
        contentType: 'application/pdf',
      },
      completeFileUpload: { id: 'file-1' },
    });
  },
}));

const decoratedText = ({
  topLabel,
  text,
}: {
  topLabel: string;
  text: string;
}) => ({
  decoratedText: { topLabel, text },
});

const MEMBER = { id: 'member-1', userEmail: 'Ada@acme.example' };

describe('Google Chat event handler', () => {
  let kvFake: KvFake;
  let coreClientFake: ReturnType<typeof createCoreClientFake>;
  let apiCalls: ReturnType<typeof stubGoogleChatApi>;
  let serviceAccountKeyJson: string;
  let googleIdTokenKeys: Awaited<
    ReturnType<typeof createGoogleChatRequestTokenSigner>
  >['googleIdTokenKeys'];
  const runAgent = vi.fn();

  const handle = async (event: GoogleChatEvent) =>
    (await googleChatEventHandler({ event })).outcome;

  const handleConnectCode = async (connectCode: string) =>
    (
      await googleChatEventHandler({
        event: buildDirectMessageEvent({ text: `connect ${connectCode}` }),
        connectCode,
      })
    ).outcome;

  const connectDomain = async (workspaceId: string) => {
    kvFake.actAsWorkspace(workspaceId);

    const { code } = await createGoogleChatConnectCode();

    return { code, outcome: await handleConnectCode(code) };
  };

  const sentTexts = () =>
    apiCalls.map(
      ({ body }) =>
        body.text ??
        body.progressText ??
        (Array.isArray(body.streamContentChunks)
          ? body.streamContentChunks[0]?.text
          : undefined),
    );

  beforeAll(async () => {
    serviceAccountKeyJson = (await createServiceAccountKey()).json;
    googleIdTokenKeys = (await createGoogleChatRequestTokenSigner())
      .googleIdTokenKeys;
  });

  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('GOOGLE_CHAT_PROJECT_NUMBER', '1034227096221');
    vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', serviceAccountKeyJson);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    kvFake = createKvFake();
    coreClientFake = createCoreClientFake({ members: [MEMBER] });
    apiCalls = stubGoogleChatApi({ googleIdTokenKeys });
    runAgent.mockReset();
    runAgent.mockResolvedValue({
      success: true,
      result: { response: 'You have 3 open deals.' },
    });

    holder.kv = kvFake.kv;
    holder.coreClient = coreClientFake.client;
    holder.runAgent = runAgent;
  });

  describe('with a connect code', () => {
    it('connects the organization of the sender and says so', async () => {
      expect((await connectDomain('workspace-1')).outcome).toBe(
        'DOMAIN_CONNECTED',
      );
      expect(sentTexts()).toEqual([GOOGLE_CHAT_DOMAIN_CONNECTED_TEXT]);
      expect(runAgent).not.toHaveBeenCalled();
    });

    it('accepts a code only once', async () => {
      const { code } = await connectDomain('workspace-1');

      expect(await handleConnectCode(code)).toBe('CONNECT_CODE_INVALID');
      expect(sentTexts()).toEqual([
        GOOGLE_CHAT_DOMAIN_CONNECTED_TEXT,
        GOOGLE_CHAT_CONNECT_CODE_INVALID_TEXT,
      ]);
    });

    it('refuses an expired code', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });

      const { code } = await createGoogleChatConnectCode();

      vi.advanceTimersByTime(16 * 60 * 1000);

      const outcome = await handleConnectCode(code);

      vi.useRealTimers();

      expect(outcome).toBe('CONNECT_CODE_INVALID');
    });

    it('does not let a second workspace take an organization until the first disconnects it', async () => {
      await connectDomain('workspace-1');

      expect((await connectDomain('workspace-2')).outcome).toBe(
        'DOMAIN_CONFLICT',
      );
      expect(sentTexts().pop()).toBe(GOOGLE_CHAT_DOMAIN_CONFLICT_TEXT);

      kvFake.actAsWorkspace('workspace-1');
      await disconnectGoogleChatDomain('10bst6t');

      expect((await connectDomain('workspace-2')).outcome).toBe(
        'DOMAIN_CONNECTED',
      );
    });
  });

  describe('with a message', () => {
    it('answers a direct message as the member with the same email, streaming the reply', async () => {
      expect(
        await handle(buildDirectMessageEvent({ text: 'How many open deals?' })),
      ).toBe('ANSWERED');
      expect(runAgent).toHaveBeenCalledWith(
        expect.objectContaining({
          runAsWorkspaceMemberId: 'member-1',
          input: 'How many open deals?',
        }),
      );
      expect(apiCalls).toMatchObject([
        {
          httpMethod: 'POST',
          path: 'spaces/5-V3-aAAAAE/streamMessages',
          body: {
            referencedMessage: expect.stringContaining(
              'spaces/5-V3-aAAAAE/messages/',
            ),
            progressText: GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
          },
        },
        {
          httpMethod: 'POST',
          path: 'spaces/5-V3-aAAAAE/streamMessages/reply-1:commit',
          body: {
            chunkToken: 'token-1',
            streamContentChunks: [{ text: 'You have 3 open deals.' }],
          },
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

    it('says what the agent is doing while it runs, then commits the answer', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      holder.listConversationMessages = async () => ({
        messages: [],
        streamCatchup: {
          chunks: [
            {
              type: 'tool-input-available',
              toolName: 'find_many_companies',
              input: {},
            },
          ],
          maxSeq: 1,
          error: null,
        },
      });
      runAgent.mockImplementation(async () => {
        await vi.advanceTimersByTimeAsync(10_000);

        return {
          success: true,
          result: { response: 'You have 3 open deals.' },
        };
      });

      try {
        expect(
          await handle(
            buildDirectMessageEvent({ text: 'How many open deals?' }),
          ),
        ).toBe('ANSWERED');
      } finally {
        vi.useRealTimers();
      }

      expect(apiCalls.map(({ path }) => path)).toEqual([
        'spaces/5-V3-aAAAAE/streamMessages',
        'spaces/5-V3-aAAAAE/streamMessages/reply-1',
        'spaces/5-V3-aAAAAE/streamMessages/reply-1:commit',
      ]);
      expect(sentTexts()).toEqual([
        GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
        'Looking up companies…',
        'You have 3 open deals.',
      ]);
      expect(apiCalls[2].body.chunkToken).toBe('token-2');
    });

    it('ends a streamed reply with a note when the member presses Stop', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      runAgent.mockImplementation(async () => {
        await handle(
          buildStreamStoppedEvent('spaces/5-V3-aAAAAE/streamMessages/reply-1'),
        );
        await vi.advanceTimersByTimeAsync(10_000);

        return {
          success: true,
          result: { response: 'You have 3 open deals.' },
        };
      });

      try {
        expect(
          await handle(
            buildDirectMessageEvent({ text: 'How many open deals?' }),
          ),
        ).toBe('FAILED');
      } finally {
        vi.useRealTimers();
      }

      expect(sentTexts()).toEqual([
        GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
        GOOGLE_CHAT_ASSISTANT_STOPPED_TEXT,
      ]);
      expect(coreClientFake.state.requests).toMatchObject([
        { status: 'FAILED' },
      ]);
    });

    it('notes a Stop for a reply that is no longer streaming and answers nothing', async () => {
      expect(
        await handle(
          buildStreamStoppedEvent('spaces/5-V3-aAAAAE/streamMessages/gone'),
        ),
      ).toBe('STOP_REQUESTED');
      expect(apiCalls).toEqual([]);
      expect(runAgent).not.toHaveBeenCalled();
    });

    it('falls back to a placeholder in the thread of the message where Google Chat does not stream', async () => {
      apiCalls = stubGoogleChatApi({
        googleIdTokenKeys,
        nextFailureStatuses: [400],
      });

      expect(await handle(buildMentionEvent('How many open deals?'))).toBe(
        'ANSWERED',
      );
      expect(sentTexts()).toEqual([
        GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
        GOOGLE_CHAT_ASSISTANT_THINKING_TEXT,
        'You have 3 open deals.',
      ]);
      expect(apiCalls[2].httpMethod).toBe('PATCH');
      expect(apiCalls[1]).toMatchObject({
        path: 'spaces/AAQA7xHX9I8/messages',
        query: { messageReplyOption: 'REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD' },
        body: {
          thread: { name: 'spaces/AAQA7xHX9I8/threads/lmOxKRGgo3c' },
        },
      });
    });

    it('answers a message only once when it is delivered twice', async () => {
      const event = buildDirectMessageEvent({ text: 'How many open deals?' });

      await handle(event);

      expect(await handle(event)).toBe('SKIPPED');
      expect(runAgent).toHaveBeenCalledTimes(1);
    });

    it('tells a sender no member matches and stores nothing', async () => {
      expect(
        await handle(
          buildDirectMessageEvent({
            text: 'How many open deals?',
            user: { email: 'stranger@acme.example' },
          }),
        ),
      ).toBe('NO_MATCHING_MEMBER');
      expect(sentTexts()).toEqual([GOOGLE_CHAT_NO_MATCHING_MEMBER_TEXT]);
      expect(coreClientFake.state.requests).toHaveLength(0);
      expect(runAgent).not.toHaveBeenCalled();
    });

    it('sends the answer as a new message when neither a stream nor a placeholder could be sent', async () => {
      apiCalls = stubGoogleChatApi({
        googleIdTokenKeys,
        nextFailureStatuses: [400, 500],
      });

      expect(
        await handle(buildDirectMessageEvent({ text: 'hello there' })),
      ).toBe('ANSWERED');
      expect(apiCalls[apiCalls.length - 1]).toMatchObject({
        httpMethod: 'POST',
        body: { text: 'You have 3 open deals.' },
      });
    });

    it('reports a failed agent run in the reply it started', async () => {
      runAgent.mockResolvedValue({ success: false, error: 'model down' });

      expect(
        await handle(buildDirectMessageEvent({ text: 'hello there' })),
      ).toBe('FAILED');
      expect(apiCalls[apiCalls.length - 1].path).toBe(
        'spaces/5-V3-aAAAAE/streamMessages/reply-1:commit',
      );
      expect(coreClientFake.state.requests).toMatchObject([
        { status: 'FAILED' },
      ]);
    });

    it('welcomes a member who opens a direct message, and stays quiet when added to a space', async () => {
      expect(await handle(buildAddedToSpaceEvent('DIRECT_MESSAGE'))).toBe(
        'WELCOMED',
      );
      expect(await handle(buildAddedToSpaceEvent('SPACE'))).toBe('SKIPPED');
      expect(sentTexts()).toEqual([GOOGLE_CHAT_ASSISTANT_HELP_TEXT]);
    });

    it('explains itself when asked for help, even with an attachment', async () => {
      expect(await handle(buildDirectMessageEvent({ text: 'help' }))).toBe(
        'HELPED',
      );
      expect(
        await handle(
          buildDirectMessageEvent({ text: 'help', attachment: [{}] }),
        ),
      ).toBe('HELPED');
      expect(sentTexts()).toEqual([
        GOOGLE_CHAT_ASSISTANT_HELP_TEXT,
        GOOGLE_CHAT_ASSISTANT_HELP_TEXT,
      ]);
      expect(runAgent).not.toHaveBeenCalled();
    });

    it('asks for text when a message holds only an attachment', async () => {
      expect(
        await handle(buildDirectMessageEvent({ text: '', attachment: [{}] })),
      ).toBe('UNSUPPORTED_MESSAGE');
      expect(sentTexts()).toEqual([
        GOOGLE_CHAT_ASSISTANT_UNSUPPORTED_MESSAGE_TEXT,
      ]);
      expect(runAgent).not.toHaveBeenCalled();
    });

    it('hands a file uploaded with a question to the agent', async () => {
      apiCalls = stubGoogleChatApi({
        googleIdTokenKeys,
        mediaResponses: {
          ClxzcGFjZXMvNS1WMy1hQUFBQUU: () => new Response(new Uint8Array([1])),
        },
      });

      expect(
        await handle(
          buildDirectMessageEvent({
            text: 'Summarize this quote',
            attachment: [buildUploadedAttachment()],
          }),
        ),
      ).toBe('ANSWERED');
      expect(runAgent).toHaveBeenCalledWith(
        expect.objectContaining({
          input: [
            {
              role: 'user',
              content: 'Summarize this quote',
              attachments: [{ fileId: 'file-1', filename: 'quote.pdf' }],
            },
          ],
          additionalInstructions: expect.stringContaining('- "quote.pdf"'),
        }),
      );
      expect(
        apiCalls.map(({ httpMethod, path }) => `${httpMethod} ${path}`),
      ).toEqual([
        'GET media/ClxzcGFjZXMvNS1WMy1hQUFBQUU',
        'PUT /upload',
        'POST spaces/5-V3-aAAAAE/streamMessages',
        'POST spaces/5-V3-aAAAAE/streamMessages/reply-3:commit',
      ]);
    });

    it('says which files it could not read and still answers the question', async () => {
      expect(
        await handle(
          buildDirectMessageEvent({
            text: 'Summarize these',
            attachment: [
              buildDriveAttachment(),
              buildUploadedAttachment({
                contentName: 'data.csv',
                contentType: 'text/csv',
              }),
            ],
          }),
        ),
      ).toBe('ANSWERED');
      expect(sentTexts()).toEqual([
        [
          'I could not read some of the files you sent:',
          '- `Forecast`: Google Drive files cannot be read. Upload the file to the chat instead.',
          '- `data.csv`: only PDF, PNG, JPEG, GIF and WebP files can be read.',
        ].join('\n'),
        GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
        'You have 3 open deals.',
      ]);
      expect(runAgent).toHaveBeenCalledWith(
        expect.objectContaining({
          input: 'Summarize these',
          additionalInstructions: expect.stringContaining(
            'These files reach you as names only',
          ),
        }),
      );
    });

    it('still answers when the note about unreadable files could not be sent', async () => {
      apiCalls = stubGoogleChatApi({
        googleIdTokenKeys,
        nextFailureStatuses: [500],
      });

      expect(
        await handle(
          buildDirectMessageEvent({
            text: 'Summarize this',
            attachment: [buildDriveAttachment()],
          }),
        ),
      ).toBe('ANSWERED');
      expect(sentTexts()).toEqual([
        expect.stringContaining('I could not read a file you sent:'),
        GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
        'You have 3 open deals.',
      ]);
    });

    it('skips an event with nothing to answer', async () => {
      expect(await handle({ chat: {} })).toBe('SKIPPED');
      expect(apiCalls).toHaveLength(0);
    });
  });

  describe('with a record link pasted in a space', () => {
    const OPPORTUNITY_ID = '6f1c2a34-5b6d-4e7f-8a9b-0c1d2e3f4a5b';
    const OPPORTUNITY_URL = `https://acme.twenty.example/object/opportunity/${OPPORTUNITY_ID}`;

    beforeEach(() => {
      coreClientFake = createCoreClientFake({
        members: [MEMBER],
        records: {
          opportunities: [
            {
              id: OPPORTUNITY_ID,
              name: 'Acme <renewal>',
              stage: 'PROPOSAL_SENT',
              amount: { amountMicros: 12500000000, currencyCode: 'USD' },
              closeDate: '2027-01-31T00:00:00.000Z',
              company: { name: 'Acme' },
            },
          ],
        },
      });
      holder.coreClient = coreClientFake.client;
    });

    it('posts a card of the record in the thread, without running the assistant', async () => {
      expect(
        await handle(
          buildLinkPreviewEvent({ url: `${OPPORTUNITY_URL}?tab=x` }),
        ),
      ).toBe('LINK_PREVIEWED');
      expect(runAgent).not.toHaveBeenCalled();
      expect(apiCalls).toEqual([
        {
          httpMethod: 'POST',
          path: 'spaces/AAQA7xHX9I8/messages',
          query: {
            requestId: 'spaces/AAQA7xHX9I8/messages/pQ3nWk8sT1c.pQ3nWk8sT1c',
            messageReplyOption: 'REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD',
          },
          body: {
            thread: { name: 'spaces/AAQA7xHX9I8/threads/pQ3nWk8sT1c' },
            cardsV2: [
              {
                cardId: 'twenty-record',
                card: {
                  header: { title: 'Acme <renewal>', subtitle: 'Opportunity' },
                  sections: [
                    {
                      widgets: [
                        decoratedText({
                          topLabel: 'Stage',
                          text: 'Proposal sent',
                        }),
                        decoratedText({
                          topLabel: 'Amount',
                          text: '12500 USD',
                        }),
                        decoratedText({
                          topLabel: 'Close date',
                          text: '2027-01-31',
                        }),
                        decoratedText({ topLabel: 'Company', text: 'Acme' }),
                        {
                          buttonList: {
                            buttons: [
                              {
                                text: 'Open in Twenty',
                                onClick: { openLink: { url: OPPORTUNITY_URL } },
                              },
                            ],
                          },
                        },
                      ],
                    },
                  ],
                },
              },
            ],
          },
        },
      ]);
    });

    it.each([
      ['of another workspace', OPPORTUNITY_URL.replace('acme', 'globex')],
      ['to a record it cannot find', OPPORTUNITY_URL.replace('6f1c', '0000')],
      [
        'to an object it does not preview',
        OPPORTUNITY_URL.replace('opportunity', 'note'),
      ],
      [
        'to a page that is not a record',
        'https://acme.twenty.example/settings',
      ],
    ])('posts nothing for a link %s', async (_case, url) => {
      expect(await handle(buildLinkPreviewEvent({ url }))).toBe('SKIPPED');
      expect(apiCalls).toHaveLength(0);
    });

    it('posts nothing when the sender matches no member', async () => {
      expect(
        await handle(
          buildLinkPreviewEvent({
            url: OPPORTUNITY_URL,
            user: { email: 'stranger@acme.example' },
          }),
        ),
      ).toBe('SKIPPED');
      expect(apiCalls).toHaveLength(0);
    });
  });
});
