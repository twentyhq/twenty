import { createHmac } from 'node:crypto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SystemPermissionFlag } from 'twenty-sdk/define';
import {
  type EnqueueJobsInput,
  type EnqueueJobsResult,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import { buildRoutePayload } from 'src/logic-functions/handlers/__tests__/build-route-payload';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import { ALLO_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import alloImportRecordingDefinition from 'src/logic-functions/allo-import-recording';
import defaultFunctionRole from 'src/roles/default-function.role';

const mocks = vi.hoisted(() => ({
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  kvDelete: vi.fn(),
  getConnection: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
  metadataMutation: vi.fn(),
  fetch: vi.fn(),
  uploadOrThrow: vi.fn(),
  enqueueJobs: vi.fn<(input: EnqueueJobsInput) => Promise<EnqueueJobsResult>>(),
}));

vi.mock('src/logic-functions/utils/upload-or-throw.util', () => ({
  uploadOrThrow: mocks.uploadOrThrow,
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  kv: { get: mocks.kvGet, set: mocks.kvSet, delete: mocks.kvDelete },
  getConnection: mocks.getConnection,
  enqueueJobs: mocks.enqueueJobs,
}));

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class MetadataApiClient {
    mutation = mocks.metadataMutation;
  },
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { alloWebhookHandler } =
  await import('src/logic-functions/handlers/allo-webhook-handler');
const { alloImportRecordingHandler } =
  await import('src/logic-functions/handlers/allo-import-recording-handler');

const SIGNING_KEY = Buffer.from('allo-test-signing-key');
const SIGNING_SECRET = `whsec_${SIGNING_KEY.toString('base64')}`;
const SIGNED_AT = 1_765_270_800_000;
const WEBHOOK_TIMESTAMP = String(SIGNED_AT / 1000);
const WEBHOOK_ID = 'msg_1';
const CONNECTION_ID = 'c0a9a7a4-4f9e-4f43-9d6c-0b6f3d1d2e11';
const ONE_HOUR_MILLISECONDS = 3_600_000;

const CALL_COMPLETED_BODY = JSON.stringify({
  topic: 'call.completed',
  version: '2.0',
  timestamp: '2026-12-09T09:05:30.000Z',
  data: {
    id: 'cll_1',
    start_date: '2026-12-09T09:00:00.000Z',
    from_number: '+33612345678',
    from_name: 'Marie Dupont',
    to: '+33112345678',
    to_name: 'Acme',
    length_in_minutes: 5.5,
    type: 'INBOUND',
    result: 'ANSWERED',
    user_email: 'john@acme.com',
  },
});

const RECORDING_DOWNLOAD_URL =
  'https://xnqvjxlmomfcdnkluulj.supabase.co/storage/v1/object/sign/recordings/cll_1.mp3?token=signed';
const FRESH_RECORDING_URL =
  'https://xnqvjxlmomfcdnkluulj.supabase.co/storage/v1/object/sign/recordings/cll_1.mp3?token=fresh';
const UPLOAD_URL = 'https://files.twenty.test/upload/file-1';
const RECORDING_ENDPOINT =
  'https://api.withallo.com/v2/api/conversations/items/cll_1/recording';
const API_KEY = 'ak_live_test_key';
const CALL_RECORDING_ID = computeAlloRecordId('call-recording:cll_1');
const buildCallCompletedBody = (data: Record<string, unknown> = {}) =>
  JSON.stringify({
    ...JSON.parse(CALL_COMPLETED_BODY),
    data: { ...JSON.parse(CALL_COMPLETED_BODY).data, ...data },
  });

const RECORDED_CALL_BODY = buildCallCompletedBody({
  recording_url: 'https://api.withallo.com/v1/assets/recordings/cll_1.mp3',
  recording_download_url: RECORDING_DOWNLOAD_URL,
  summary: 'Marie asked about her invoice.',
  transcriptions: [
    {
      source: 'EXTERNAL',
      time: '2026-12-09T09:00:05.000Z',
      text: 'Hi, I have a question about my invoice.',
    },
    {
      source: 'USER',
      time: '2026-12-09T09:00:12.000Z',
      text: 'Of course, let me check.',
    },
  ],
});

const buildSummaryUpdatedBody = ({
  version,
  content,
}: {
  version: number;
  content: string;
}) =>
  JSON.stringify({
    topic: 'summary.updated',
    data: {
      call_id: 'cll_1',
      template_key: 'MARKDOWN_CLASSIC',
      content,
      version,
    },
  });

const ANSWER_KEY = 'allo-call-answer:INBOUND:33612345678:33112345678';

const buildCallAnsweredBody = ({
  startedAt = '2026-12-09T09:00:00.000Z',
  answeredAt = '2026-12-09T09:00:08.000Z',
}: { startedAt?: string; answeredAt?: string } = {}) =>
  JSON.stringify({
    topic: 'call.answered',
    data: {
      from_number: '+33612345678',
      to_number: '+33112345678',
      direction: 'INBOUND',
      started_at: startedAt,
      answered_at: answeredAt,
    },
  });

const CALL_ANSWERED_BODY = buildCallAnsweredBody();

const REGISTRATION: AlloWebhookRegistration = {
  webhookId: 'ep_1',
  signingSecret: SIGNING_SECRET,
};

const sign = ({
  rawBody,
  key = SIGNING_KEY,
}: {
  rawBody: string;
  key?: Buffer;
}) =>
  `v1,${createHmac('sha256', key)
    .update(`${WEBHOOK_ID}.${WEBHOOK_TIMESTAMP}.${rawBody}`)
    .digest('base64')}`;

const buildDelivery = ({
  rawBody = CALL_COMPLETED_BODY,
  signature = sign({ rawBody }),
  queryStringParameters = { connectionId: CONNECTION_ID },
  receivedAt = SIGNED_AT,
}: {
  rawBody?: string;
  signature?: string;
  queryStringParameters?: Record<string, string>;
  receivedAt?: number;
} = {}): Parameters<typeof alloWebhookHandler>[0] => ({
  ...buildRoutePayload({
    queryStringParameters,
    headers: {
      'webhook-id': WEBHOOK_ID,
      'webhook-timestamp': WEBHOOK_TIMESTAMP,
      'webhook-signature': signature,
    },
    rawBody,
  }),
  receivedAt,
});

const INVALID_SIGNATURE = {
  success: false,
  error: 'Invalid Allo webhook signature',
};
const NO_STORED_WEBHOOK = {
  success: false,
  error: 'No webhook is stored for this Allo connection',
};

const twenty = { fake: createFakeTwenty() };
const storedValues = new Map<string, unknown>();

const answerFetch = async (
  input: string | URL | Request,
): Promise<Response> => {
  const url = String(input);

  if (url.startsWith('https://xnqvjxlmomfcdnkluulj.supabase.co/')) {
    return new Response(new Uint8Array([1, 2, 3]), {
      headers: { 'content-length': '3' },
    });
  }

  if (url === RECORDING_ENDPOINT) {
    return Response.json({ data: { url: FRESH_RECORDING_URL } });
  }

  return new Response(null, { status: 404 });
};

const queuedImportPayloads = () =>
  mocks.enqueueJobs.mock.calls.flatMap(([{ jobs = [] }]) =>
    jobs.map(({ payload = {} }) => payload),
  );

const deliverAndImportRecording = async (
  delivery: Parameters<typeof alloWebhookHandler>[0],
) => {
  const result = await alloWebhookHandler(delivery);

  for (const payload of queuedImportPayloads()) {
    await alloImportRecordingHandler(payload);
  }

  mocks.enqueueJobs.mockClear();

  return result;
};

const fetchedUrls = () =>
  mocks.fetch.mock.calls.map(([input]) => String(input));

describe('alloWebhookHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv('APPLICATION_ID', 'application-1');
    storedValues.clear();
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === `allo-webhook:${CONNECTION_ID}`
        ? REGISTRATION
        : (storedValues.get(key) ?? null),
    );
    mocks.kvSet.mockImplementation(async (key: string, value: unknown) => {
      storedValues.set(key, value);
    });
    mocks.kvDelete.mockImplementation(async (key: string) =>
      storedValues.delete(key),
    );
    mocks.getConnection.mockResolvedValue({ accessToken: API_KEY });
    mocks.metadataMutation.mockImplementation(
      async (request: Record<string, unknown>) => {
        // Mirrors the server guard on createFileUpload and completeFileUpload
        if (
          !defaultFunctionRole.config.permissionFlagUniversalIdentifiers?.includes(
            SystemPermissionFlag.UPLOAD_FILE,
          )
        ) {
          throw new Error('Forbidden: the role lacks UPLOAD_FILE');
        }

        if (!('createFileUpload' in request)) {
          return { completeFileUpload: { id: 'file-1' } };
        }

        return {
          createFileUpload: {
            fileId: 'file-1',
            uploadUrl: UPLOAD_URL,
            contentType: 'audio/mpeg',
          },
        };
      },
    );
    mocks.fetch.mockImplementation(answerFetch);
    mocks.uploadOrThrow.mockImplementation(
      async ({ body }: { body: ReadableStream<Uint8Array> }) => {
        await new Response(body).arrayBuffer();
      },
    );
    vi.stubGlobal('fetch', mocks.fetch);
    twenty.fake = createFakeTwenty();
    twenty.fake.seed({
      collection: 'workspaceMembers',
      records: [{ id: 'member-john', userEmail: 'john@acme.com' }],
    });
    mocks.query.mockImplementation(twenty.fake.query);
    mocks.mutation.mockImplementation(twenty.fake.mutation);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should save a signed call.completed event as a Call', async () => {
    await expect(alloWebhookHandler(buildDelivery())).resolves.toEqual({
      success: true,
      callId: 'cll_1',
      outcome: 'CREATED',
      createdParticipantCount: 2,
      createdTargetCount: 0,
      recordingOutcome: 'SKIPPED_EMPTY',
      hasAudio: false,
      isAudioImportQueued: false,
    });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({
        title: 'Call with Marie Dupont',
        externalId: 'cll_1',
        applicationId: 'application-1',
      }),
    ]);
    expect(twenty.fake.list('callParticipants')).toContainEqual(
      expect.objectContaining({ role: 'TO', workspaceMemberId: 'member-john' }),
    );
  });

  it.each([
    {
      name: 'five minutes after it was signed',
      offsetSeconds: 300,
      expected: { success: true },
    },
    {
      name: 'more than five minutes after it was signed',
      offsetSeconds: 301,
      expected: INVALID_SIGNATURE,
    },
    {
      name: 'more than five minutes before it was signed',
      offsetSeconds: -301,
      expected: INVALID_SIGNATURE,
    },
  ])(
    'should judge a delivery that arrived $name',
    async ({ offsetSeconds, expected }) => {
      await expect(
        alloWebhookHandler(
          buildDelivery({ receivedAt: SIGNED_AT + offsetSeconds * 1000 }),
        ),
      ).resolves.toMatchObject(expected);
    },
  );

  it('should refuse a delivery that carries no arrival time', async () => {
    await expect(
      alloWebhookHandler(buildDelivery({ receivedAt: Number.NaN })),
    ).resolves.toEqual(INVALID_SIGNATURE);
  });

  it('should save a call whose job runs long after the delivery arrived', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(SIGNED_AT + ONE_HOUR_MILLISECONDS);

    await expect(alloWebhookHandler(buildDelivery())).resolves.toMatchObject({
      success: true,
      callId: 'cll_1',
    });
  });

  it('should refuse a delivery signed with another secret', async () => {
    await expect(
      alloWebhookHandler(
        buildDelivery({
          signature: sign({
            rawBody: CALL_COMPLETED_BODY,
            key: Buffer.from('another-key'),
          }),
        }),
      ),
    ).resolves.toEqual(INVALID_SIGNATURE);
    expect(twenty.fake.list('calls')).toEqual([]);
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining(INVALID_SIGNATURE.error),
      { connectedAccountId: CONNECTION_ID, webhookId: WEBHOOK_ID },
    );
  });

  it('should refuse a delivery that names no connection', async () => {
    await expect(
      alloWebhookHandler(buildDelivery({ queryStringParameters: {} })),
    ).resolves.toEqual(NO_STORED_WEBHOOK);
  });

  it('should refuse a delivery for a connection with no registration', async () => {
    mocks.kvGet.mockResolvedValue(null);

    await expect(alloWebhookHandler(buildDelivery())).resolves.toEqual(
      NO_STORED_WEBHOOK,
    );
    expect(twenty.fake.list('calls')).toEqual([]);
  });

  it('should refuse a call.completed event without a call id', async () => {
    const rawBody = JSON.stringify({ topic: 'call.completed', data: {} });

    await expect(
      alloWebhookHandler(buildDelivery({ rawBody })),
    ).resolves.toEqual({ success: false, error: 'Invalid Allo webhook event' });
  });

  it.each([
    ['without a call type', { type: null }],
    ['with an unknown call type', { type: 'INTERNAL' }],
  ])('should refuse a call.completed event %s', async (_case, data) => {
    const rawBody = buildCallCompletedBody(data);

    await expect(
      alloWebhookHandler(buildDelivery({ rawBody })),
    ).resolves.toEqual({ success: false, error: 'Invalid Allo webhook event' });
    expect(twenty.fake.list('calls')).toEqual([]);
  });

  it('should save a call whose dates are not dates, without its times', async () => {
    const rawBody = buildCallCompletedBody({
      start_date: 'not a date',
      transcriptions: [{ source: 'USER', time: 'soon', text: 'Hello' }],
    });

    await expect(
      alloWebhookHandler(buildDelivery({ rawBody })),
    ).resolves.toMatchObject({ success: true });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({ startedAt: null }),
    ]);
    expect(twenty.fake.list('callRecordings')[0]?.transcript).toEqual([
      expect.objectContaining({ words: [{ text: 'Hello' }] }),
    ]);
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('sent start_date "not a date"'),
    );
  });

  it('should acknowledge topics other than call.completed without writing', async () => {
    const rawBody = JSON.stringify({
      topic: 'tag.added',
      data: { call_id: 'cll_1', tag_key: 'urgent' },
    });

    await expect(
      alloWebhookHandler(buildDelivery({ rawBody })),
    ).resolves.toEqual({ success: true, skipped: true, topic: 'tag.added' });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  describe('summary edits', () => {
    it('should put the edited summary on the recording', async () => {
      await alloWebhookHandler(buildDelivery({ rawBody: RECORDED_CALL_BODY }));

      await expect(
        alloWebhookHandler(
          buildDelivery({
            rawBody: buildSummaryUpdatedBody({
              version: 2,
              content: '## Edited',
            }),
          }),
        ),
      ).resolves.toEqual({
        success: true,
        callId: 'cll_1',
        summaryOutcome: 'UPDATED',
      });
      expect(twenty.fake.list('callRecordings')[0]?.summary).toEqual({
        blocknote: null,
        markdown: '## Edited',
      });
    });

    it('should ignore an edit older than the one already saved', async () => {
      await alloWebhookHandler(buildDelivery({ rawBody: RECORDED_CALL_BODY }));
      await alloWebhookHandler(
        buildDelivery({
          rawBody: buildSummaryUpdatedBody({ version: 3, content: 'Latest' }),
        }),
      );

      await expect(
        alloWebhookHandler(
          buildDelivery({
            rawBody: buildSummaryUpdatedBody({ version: 2, content: 'Older' }),
          }),
        ),
      ).resolves.toMatchObject({ summaryOutcome: 'SKIPPED_OLDER' });
      expect(twenty.fake.list('callRecordings')[0]?.summary).toMatchObject({
        markdown: 'Latest',
      });
    });

    it('should keep an edit over the AI summary when the call is delivered again', async () => {
      await alloWebhookHandler(buildDelivery({ rawBody: RECORDED_CALL_BODY }));
      await alloWebhookHandler(
        buildDelivery({
          rawBody: buildSummaryUpdatedBody({ version: 2, content: 'Edited' }),
        }),
      );

      await alloWebhookHandler(buildDelivery({ rawBody: RECORDED_CALL_BODY }));

      expect(twenty.fake.list('callRecordings')[0]?.summary).toMatchObject({
        markdown: 'Edited',
      });
    });

    it('should put an edit on a recording in the trash without restoring it', async () => {
      twenty.fake.seed({
        collection: 'callRecordings',
        records: [{ id: CALL_RECORDING_ID, deletedAt: '2026-12-10T00:00:00Z' }],
      });

      await expect(
        alloWebhookHandler(
          buildDelivery({
            rawBody: buildSummaryUpdatedBody({ version: 2, content: 'Edited' }),
          }),
        ),
      ).resolves.toMatchObject({ summaryOutcome: 'UPDATED' });
      expect(twenty.fake.list('callRecordings')).toEqual([
        expect.objectContaining({
          deletedAt: '2026-12-10T00:00:00Z',
          summary: { blocknote: null, markdown: 'Edited' },
        }),
      ]);
    });

    it('should ignore an older edit of a recording in the trash', async () => {
      twenty.fake.seed({
        collection: 'callRecordings',
        records: [
          {
            id: CALL_RECORDING_ID,
            deletedAt: '2026-12-10T00:00:00Z',
            alloSummaryVersion: 3,
          },
        ],
      });

      await expect(
        alloWebhookHandler(
          buildDelivery({
            rawBody: buildSummaryUpdatedBody({ version: 2, content: 'Older' }),
          }),
        ),
      ).resolves.toMatchObject({ summaryOutcome: 'SKIPPED_OLDER' });
    });

    it('should skip an edit of a call trashed before its recording was saved', async () => {
      twenty.fake.seed({
        collection: 'calls',
        records: [
          {
            id: computeAlloRecordId('call:cll_1'),
            deletedAt: '2026-12-10T00:00:00Z',
          },
        ],
      });

      await expect(
        alloWebhookHandler(
          buildDelivery({
            rawBody: buildSummaryUpdatedBody({ version: 2, content: 'Edited' }),
          }),
        ),
      ).resolves.toMatchObject({ summaryOutcome: 'SKIPPED_DELETED' });
      expect(twenty.fake.list('callRecordings')).toEqual([]);
    });

    it('should retry an edit of a live call whose recording is not saved yet', async () => {
      twenty.fake.seed({
        collection: 'calls',
        records: [{ id: computeAlloRecordId('call:cll_1') }],
      });

      await expect(
        alloWebhookHandler(
          buildDelivery({
            rawBody: buildSummaryUpdatedBody({ version: 2, content: 'Edited' }),
          }),
        ),
      ).rejects.toThrow('the recording of Allo call cll_1 does not exist yet');
    });

    it('should retry an edit that arrives before its call', async () => {
      await expect(
        alloWebhookHandler(
          buildDelivery({
            rawBody: buildSummaryUpdatedBody({ version: 2, content: 'Edited' }),
          }),
        ),
      ).rejects.toThrow('the recording of Allo call cll_1 does not exist yet');
    });

    it('should refuse a summary.updated event without a version', async () => {
      const rawBody = JSON.stringify({
        topic: 'summary.updated',
        data: { call_id: 'cll_1', content: 'Edited' },
      });

      await expect(
        alloWebhookHandler(buildDelivery({ rawBody })),
      ).resolves.toEqual({
        success: false,
        error: 'Invalid Allo webhook event',
      });
    });
  });

  describe('answered calls', () => {
    it('should set the answer time on a call that arrives after it', async () => {
      await expect(
        alloWebhookHandler(buildDelivery({ rawBody: CALL_ANSWERED_BODY })),
      ).resolves.toEqual({ success: true, answerOutcome: 'STORED' });

      await alloWebhookHandler(buildDelivery());

      expect(twenty.fake.list('calls')).toEqual([
        expect.objectContaining({ answeredAt: '2026-12-09T09:00:08.000Z' }),
      ]);
      expect(storedValues.has(ANSWER_KEY)).toBe(false);
    });

    it('should set the answer time when call.answered starts about a second before call.completed', async () => {
      await alloWebhookHandler(
        buildDelivery({
          rawBody: buildCallAnsweredBody({
            startedAt: '2026-12-09T08:59:58.910Z',
            answeredAt: '2026-12-09T09:00:06.000Z',
          }),
        }),
      );
      await alloWebhookHandler(buildDelivery());

      expect(twenty.fake.list('calls')).toEqual([
        expect.objectContaining({ answeredAt: '2026-12-09T09:00:06.000Z' }),
      ]);
      expect(storedValues.has(ANSWER_KEY)).toBe(false);
    });

    it('should keep the answer of a later call between the same numbers for that call', async () => {
      const laterAnswer = {
        startedAt: '2026-12-09T09:03:00.000Z',
        answeredAt: '2026-12-09T09:03:04.000Z',
      };

      await alloWebhookHandler(buildDelivery({ rawBody: CALL_ANSWERED_BODY }));
      await alloWebhookHandler(
        buildDelivery({ rawBody: buildCallAnsweredBody(laterAnswer) }),
      );
      await alloWebhookHandler(buildDelivery());

      expect(twenty.fake.list('calls')).toEqual([
        expect.objectContaining({ answeredAt: '2026-12-09T09:00:08.000Z' }),
      ]);
      expect(storedValues.get(ANSWER_KEY)).toEqual([laterAnswer]);
    });

    it('should keep the answer time when Allo delivers the call again', async () => {
      await alloWebhookHandler(buildDelivery({ rawBody: CALL_ANSWERED_BODY }));
      await alloWebhookHandler(buildDelivery());
      await alloWebhookHandler(buildDelivery());

      expect(twenty.fake.list('calls')).toEqual([
        expect.objectContaining({ answeredAt: '2026-12-09T09:00:08.000Z' }),
      ]);
    });

    it('should refuse a call.answered event without an answer time', async () => {
      const rawBody = JSON.stringify({
        topic: 'call.answered',
        data: { started_at: '2026-12-09T09:00:00.000Z' },
      });

      await expect(
        alloWebhookHandler(buildDelivery({ rawBody })),
      ).resolves.toEqual({
        success: false,
        error: 'Invalid Allo webhook event',
      });
    });
  });

  describe('call recordings', () => {
    it('should save the recording, transcript and summary of a finished call', async () => {
      await expect(
        deliverAndImportRecording(
          buildDelivery({ rawBody: RECORDED_CALL_BODY }),
        ),
      ).resolves.toMatchObject({
        recordingOutcome: 'CREATED',
        isAudioImportQueued: true,
      });
      expect(twenty.fake.list('callRecordings')).toEqual([
        expect.objectContaining({
          id: CALL_RECORDING_ID,
          callId: twenty.fake.list('calls')[0]?.id,
          title: 'Call with Marie Dupont',
          status: 'COMPLETED',
          externalRecordingId: 'cll_1',
          startedAt: '2026-12-09T09:00:00.000Z',
          endedAt: '2026-12-09T09:05:30.000Z',
          summary: {
            blocknote: null,
            markdown: 'Marie asked about her invoice.',
          },
          transcript: [
            {
              participant: { name: 'Marie Dupont' },
              words: [
                {
                  text: 'Hi, I have a question about my invoice.',
                  start_timestamp: { relative: 5 },
                },
              ],
            },
            {
              participant: { name: 'Acme' },
              words: [
                {
                  text: 'Of course, let me check.',
                  start_timestamp: { relative: 12 },
                },
              ],
            },
          ],
          audio: [{ fileId: 'file-1', label: 'recording.mp3' }],
        }),
      ]);
      expect(fetchedUrls()).toEqual([RECORDING_DOWNLOAD_URL]);
      expect(mocks.uploadOrThrow).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          sizeBytes: 3,
          uploadUrl: UPLOAD_URL,
          contentType: 'audio/mpeg',
        }),
      );
    });

    it('should name the call, its recording and the caller in the transcript after the linked person', async () => {
      twenty.fake.seed({
        collection: 'people',
        records: [
          {
            id: 'person-marie',
            name: { firstName: 'Marie', lastName: 'Curie' },
            phones: {
              primaryPhoneCallingCode: '+33',
              primaryPhoneNumber: '612345678',
              additionalPhones: [],
            },
          },
        ],
      });

      await deliverAndImportRecording(
        buildDelivery({ rawBody: RECORDED_CALL_BODY }),
      );

      expect(twenty.fake.list('calls')).toEqual([
        expect.objectContaining({ title: 'Call with Marie Curie' }),
      ]);
      expect(twenty.fake.list('callRecordings')).toEqual([
        expect.objectContaining({ title: 'Call with Marie Curie' }),
      ]);
      expect(twenty.fake.list('callRecordings')[0]).toMatchObject({
        transcript: [
          { participant: { name: 'Marie Curie' } },
          { participant: { name: 'Acme' } },
        ],
      });
    });

    it('should ask Allo for a fresh link when the event carries none', async () => {
      const rawBody = buildCallCompletedBody({
        recording_url:
          'https://api.withallo.com/v1/assets/recordings/cll_1.mp3',
      });

      await deliverAndImportRecording(buildDelivery({ rawBody }));

      expect(fetchedUrls()).toEqual([RECORDING_ENDPOINT, FRESH_RECORDING_URL]);
      expect(twenty.fake.list('callRecordings')).toEqual([
        expect.objectContaining({ audio: [expect.anything()] }),
      ]);
      expect(mocks.fetch.mock.calls[0]?.[1]?.headers).toMatchObject({
        Authorization: `Api-Key ${API_KEY}`,
      });
    });

    it('should save the transcript without audio when Allo refuses the recording link', async () => {
      mocks.fetch.mockImplementation(async (input) =>
        String(input) === RECORDING_ENDPOINT
          ? Response.json(
              { error: { code: 'RECORDING_ACCESS_DENIED' } },
              { status: 403 },
            )
          : answerFetch(input),
      );
      const rawBody = buildCallCompletedBody({
        recording_url:
          'https://api.withallo.com/v1/assets/recordings/cll_1.mp3',
        concatenated_transcript: 'Hi',
        transcriptions: [{ source: 'EXTERNAL', time: null, text: 'Hi' }],
      });

      await deliverAndImportRecording(buildDelivery({ rawBody }));

      expect(twenty.fake.list('callRecordings')).toEqual([
        expect.objectContaining({
          transcript: [
            { participant: { name: 'Marie Dupont' }, words: [{ text: 'Hi' }] },
          ],
        }),
      ]);
      expect(twenty.fake.list('callRecordings')[0]).not.toHaveProperty('audio');
    });

    it('should skip a recording larger than Twenty accepts without uploading it', async () => {
      mocks.fetch.mockResolvedValue(
        new Response(new Uint8Array([1]), {
          headers: { 'content-length': String(600 * 1024 * 1024) },
        }),
      );

      await deliverAndImportRecording(
        buildDelivery({ rawBody: RECORDED_CALL_BODY }),
      );

      expect(mocks.metadataMutation).not.toHaveBeenCalled();
      expect(mocks.uploadOrThrow).not.toHaveBeenCalled();
    });

    it('should ask Twenty to retry the import of a download without a content length, keeping the transcript', async () => {
      mocks.fetch.mockImplementation(async () => {
        const response = new Response('chunked');

        response.headers.delete('content-length');

        return response;
      });

      await expect(
        deliverAndImportRecording(
          buildDelivery({ rawBody: RECORDED_CALL_BODY }),
        ),
      ).rejects.toThrow(RetryableLogicFunctionError);
      expect(twenty.fake.list('callRecordings')).toEqual([
        expect.objectContaining({ id: CALL_RECORDING_ID }),
      ]);
    });

    it('should not download the recording again when Allo delivers the call again', async () => {
      await deliverAndImportRecording(
        buildDelivery({ rawBody: RECORDED_CALL_BODY }),
      );
      mocks.fetch.mockClear();

      await expect(
        alloWebhookHandler(buildDelivery({ rawBody: RECORDED_CALL_BODY })),
      ).resolves.toMatchObject({
        recordingOutcome: 'UPDATED',
        hasAudio: true,
        isAudioImportQueued: false,
      });
      expect(mocks.enqueueJobs).not.toHaveBeenCalled();
      expect(mocks.fetch).not.toHaveBeenCalled();
      expect(twenty.fake.list('callRecordings')).toHaveLength(1);
    });

    it('should fill in a recording a concurrent delivery created first', async () => {
      twenty.fake.runBeforeNextMutation({
        mutationName: 'createCallRecording',
        run: () =>
          twenty.fake.seed({
            collection: 'callRecordings',
            records: [{ id: CALL_RECORDING_ID }],
          }),
      });

      await expect(
        alloWebhookHandler(buildDelivery({ rawBody: RECORDED_CALL_BODY })),
      ).resolves.toMatchObject({ recordingOutcome: 'UPDATED' });
      expect(twenty.fake.list('callRecordings')).toEqual([
        expect.objectContaining({
          id: CALL_RECORDING_ID,
          summary: {
            blocknote: null,
            markdown: 'Marie asked about her invoice.',
          },
        }),
      ]);
    });

    it('should leave a recording in the trash alone', async () => {
      twenty.fake.seed({
        collection: 'callRecordings',
        records: [{ id: CALL_RECORDING_ID, deletedAt: '2026-12-10T00:00:00Z' }],
      });

      await expect(
        alloWebhookHandler(buildDelivery({ rawBody: RECORDED_CALL_BODY })),
      ).resolves.toMatchObject({
        recordingOutcome: 'SKIPPED_DELETED',
        isAudioImportQueued: false,
      });
      expect(mocks.enqueueJobs).not.toHaveBeenCalled();
    });
    it('should queue the audio import with a long timeout instead of downloading during the delivery', async () => {
      await alloWebhookHandler(buildDelivery({ rawBody: RECORDED_CALL_BODY }));

      expect(mocks.fetch).not.toHaveBeenCalled();
      expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith({
        logicFunctionUniversalIdentifier:
          ALLO_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        retryLimit: 2,
        jobs: [
          {
            payload: {
              connectedAccountId: CONNECTION_ID,
              alloCallId: 'cll_1',
              recordingDownloadUrl: RECORDING_DOWNLOAD_URL,
            },
          },
        ],
      });
      expect(alloImportRecordingDefinition.config.timeoutSeconds).toBe(900);
    });

    it('should skip an import job whose recording was deleted meanwhile', async () => {
      await expect(
        alloImportRecordingHandler({
          connectedAccountId: CONNECTION_ID,
          alloCallId: 'cll_1',
          recordingDownloadUrl: RECORDING_DOWNLOAD_URL,
        }),
      ).resolves.toEqual({ success: true, audioOutcome: 'NOT_FOUND' });
      expect(mocks.fetch).not.toHaveBeenCalled();
    });

    it('should refuse an import job without a call id', async () => {
      await expect(
        alloImportRecordingHandler({ connectedAccountId: CONNECTION_ID }),
      ).resolves.toEqual({
        success: false,
        error: 'Invalid Allo recording import job',
      });
    });
  });

  it.each([
    {
      name: 'Twenty cannot save the call',
      breakDependency: () => twenty.fake.breakWith(new Error('server down')),
      expectedMessage: `cll_1 of Allo connection ${CONNECTION_ID} failed: server down`,
    },
    {
      name: 'the registration cannot be read',
      breakDependency: () =>
        mocks.kvGet.mockRejectedValue(new Error('kv.get() failed: HTTP 503')),
      expectedMessage: 'kv.get() failed: HTTP 503',
    },
  ])(
    'should ask Twenty to retry when $name',
    async ({ breakDependency, expectedMessage }) => {
      breakDependency();

      const error = await alloWebhookHandler(buildDelivery()).catch(
        (thrown: unknown) => thrown,
      );

      expect(error).toBeInstanceOf(RetryableLogicFunctionError);
      expect(error).toHaveProperty(
        'message',
        expect.stringContaining(expectedMessage),
      );
    },
  );
});
