import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { alloBackfillCallsHandler } =
  await import('src/logic-functions/handlers/allo-backfill-calls-handler');

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = 'c0a9a7a4-4f9e-4f43-9d6c-0b6f3d1d2e11';
const SEARCH_PATH = '/v2/api/conversations/items/search';
const BACKFILL_PAGE = {
  connectedAccountId: CONNECTION_ID,
  from: '2026-11-15',
  to: '2026-12-16',
  page: 1,
};

const INBOUND_ITEM = {
  id: 'cll-1',
  type: 'CALL',
  direction: 'INBOUND',
  allo_number: '+33112345678',
  contact_number: '+33612345678',
  contacts: [{ id: 'cnt-1', name: 'Marie Dupont' }],
  user: { id: 'usr-1', name: 'John', email: 'john@acme.com' },
  date: '2026-12-09T09:00:00.000Z',
  duration: 330,
  recording_duration: 300,
  result: 'ANSWERED',
  recording_url: 'https://storage.withallo.com/recordings/cll-1.mp3',
  summary: 'Marie asked about her invoice.',
  transcript: [
    {
      source: 'EXTERNAL',
      time: '2026-12-09T09:00:05.000Z',
      text: 'Hi, I have a question about my invoice.',
    },
  ],
};

const OUTBOUND_ITEM = {
  ...INBOUND_ITEM,
  id: 'cll-2',
  direction: 'OUTBOUND',
  contact_number: '+33699999999',
  contacts: [],
  recording_url: null,
  summary: null,
  transcript: null,
};

const MARIE = {
  id: 'person-marie',
  phones: {
    primaryPhoneCallingCode: '+33',
    primaryPhoneNumber: '612345678',
    additionalPhones: [],
  },
};

const allo = { fake: createFakeAllo() };
const twenty = { fake: createFakeTwenty() };
const searchRequests: unknown[] = [];

const answerSearch = ({
  data,
  hasMore = false,
}: {
  data: unknown[];
  hasMore?: boolean;
}) =>
  allo.fake.answer({
    method: 'POST',
    path: SEARCH_PATH,
    respond: () =>
      Response.json({
        data,
        pagination: { page: 1, size: 25, has_more: hasMore },
      }),
  });

describe('alloBackfillCallsHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('APPLICATION_ID', 'application-1');
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    allo.fake = createFakeAllo();
    searchRequests.length = 0;
    vi.stubGlobal('fetch', (input: string, init?: RequestInit) => {
      if (input.endsWith(SEARCH_PATH)) {
        searchRequests.push(JSON.parse(String(init?.body)));
      }

      return allo.fake.fetch(input, init);
    });
    twenty.fake = createFakeTwenty();
    twenty.fake.seed({ collection: 'people', records: [MARIE] });
    twenty.fake.seed({
      collection: 'workspaceMembers',
      records: [{ id: 'member-john', userEmail: 'john@acme.com' }],
    });
    mocks.query.mockImplementation(twenty.fake.query);
    mocks.mutation.mockImplementation(twenty.fake.mutation);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should ask Allo for one page of calls with their transcripts, newest first', async () => {
    answerSearch({ data: [] });

    await alloBackfillCallsHandler(BACKFILL_PAGE);

    expect(searchRequests).toEqual([
      {
        type: 'CALL',
        date: { from: '2026-11-15', to: '2026-12-16' },
        sort: 'DATE_DESC',
        extend: 'transcript',
        page: 1,
        size: 25,
      },
    ]);
  });

  it('should log each past call on the matched person and teammate, with its transcript and summary', async () => {
    answerSearch({ data: [INBOUND_ITEM] });

    await expect(alloBackfillCallsHandler(BACKFILL_PAGE)).resolves.toEqual({
      success: true,
      syncedCallCount: 1,
      skippedCallCount: 0,
      isNextPageQueued: false,
    });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({
        id: computeAlloRecordId('call:cll-1'),
        title: 'Call with Marie Dupont',
        direction: 'INBOUND',
        status: 'ANSWERED',
        startedAt: '2026-12-09T09:00:00.000Z',
        endedAt: '2026-12-09T09:05:00.000Z',
        externalId: 'cll-1',
      }),
    ]);
    expect(twenty.fake.list('callParticipants')).toEqual([
      expect.objectContaining({
        role: 'FROM',
        handle: '+33612345678',
        displayName: 'Marie Dupont',
        personId: 'person-marie',
      }),
      expect.objectContaining({
        role: 'TO',
        handle: '+33112345678',
        displayName: 'John',
        workspaceMemberId: 'member-john',
      }),
    ]);
    expect(twenty.fake.list('callRecordings')).toEqual([
      expect.objectContaining({
        summary: {
          blocknote: null,
          markdown: 'Marie asked about her invoice.',
        },
        transcript: [
          expect.objectContaining({
            words: [
              expect.objectContaining({
                text: 'Hi, I have a question about my invoice.',
              }),
            ],
          }),
        ],
      }),
    ]);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });

  it('should leave a past caller nobody in Twenty has unmatched rather than add them', async () => {
    answerSearch({ data: [OUTBOUND_ITEM] });

    await alloBackfillCallsHandler(BACKFILL_PAGE);

    expect(twenty.fake.list('people')).toEqual([MARIE]);
    expect(twenty.fake.list('callParticipants')).toEqual([
      expect.objectContaining({
        role: 'FROM',
        handle: '+33112345678',
        workspaceMemberId: 'member-john',
      }),
      expect.objectContaining({
        role: 'TO',
        handle: '+33699999999',
        personId: null,
      }),
    ]);
    expect(twenty.fake.list('callRecordings')).toEqual([]);
  });

  it('should queue the next page while Allo has more calls', async () => {
    answerSearch({ data: [OUTBOUND_ITEM], hasMore: true });

    await expect(alloBackfillCallsHandler(BACKFILL_PAGE)).resolves.toEqual({
      success: true,
      syncedCallCount: 1,
      skippedCallCount: 0,
      isNextPageQueued: true,
    });
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        jobs: [
          {
            payload: { ...BACKFILL_PAGE, page: 2 },
            jobId: `allo-backfill-${CONNECTION_ID}-2`,
          },
        ],
      }),
    ]);
  });

  it('should stop after the last page it is allowed to import', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    answerSearch({ data: [OUTBOUND_ITEM], hasMore: true });

    await expect(
      alloBackfillCallsHandler({ ...BACKFILL_PAGE, page: 80 }),
    ).resolves.toMatchObject({ isNextPageQueued: false });
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('after 80 pages with more left in Allo'),
    );
  });

  it('should skip a call it cannot read and import the rest of the page', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    answerSearch({
      data: [{ type: 'CALL', direction: 'INBOUND' }, INBOUND_ITEM],
    });

    await expect(
      alloBackfillCallsHandler(BACKFILL_PAGE),
    ).resolves.toMatchObject({ success: true, syncedCallCount: 1 });
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('Skipped 1 unreadable calls on page 1'),
    );
  });

  it('should leave a call the webhook already logged as it is', async () => {
    const loggedCall = {
      id: computeAlloRecordId('call:cll-1'),
      title: 'Call with Marie',
      answeredAt: '2026-12-09T09:00:08.000Z',
    };

    twenty.fake.seed({ collection: 'calls', records: [loggedCall] });
    answerSearch({ data: [INBOUND_ITEM] });

    await expect(
      alloBackfillCallsHandler(BACKFILL_PAGE),
    ).resolves.toMatchObject({ syncedCallCount: 0, skippedCallCount: 1 });
    expect(twenty.fake.list('calls')).toEqual([loggedCall]);
    expect(twenty.fake.list('callRecordings')).toEqual([]);
  });

  it('should log each call once when a page is imported twice', async () => {
    answerSearch({ data: [INBOUND_ITEM, OUTBOUND_ITEM] });

    await alloBackfillCallsHandler(BACKFILL_PAGE);
    await alloBackfillCallsHandler(BACKFILL_PAGE);

    expect(twenty.fake.list('calls')).toHaveLength(2);
    expect(twenty.fake.list('callParticipants')).toHaveLength(4);
    expect(twenty.fake.list('callRecordings')).toHaveLength(1);
  });

  it('should name a past call and its caller in the transcript after the linked person', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [{ ...MARIE, name: { firstName: 'Marie', lastName: 'Curie' } }],
    });
    answerSearch({ data: [INBOUND_ITEM] });

    await alloBackfillCallsHandler(BACKFILL_PAGE);

    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({ title: 'Call with Marie Curie' }),
    ]);
    expect(twenty.fake.list('callRecordings')[0]).toMatchObject({
      transcript: [{ participant: { name: 'Marie Curie' } }],
    });
  });

  it('should still queue the next page when a call on this page fails', async () => {
    answerSearch({ data: [INBOUND_ITEM], hasMore: true });
    twenty.fake.breakWith(new Error('Twenty is unavailable'));

    await expect(
      alloBackfillCallsHandler(BACKFILL_PAGE),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        jobs: [
          expect.objectContaining({ payload: { ...BACKFILL_PAGE, page: 2 } }),
        ],
      }),
    ]);
  });

  it('should keep a deleted call deleted', async () => {
    twenty.fake.seed({
      collection: 'calls',
      records: [
        {
          id: computeAlloRecordId('call:cll-1'),
          deletedAt: '2026-12-10T00:00:00.000Z',
        },
      ],
    });
    answerSearch({ data: [INBOUND_ITEM] });

    await expect(
      alloBackfillCallsHandler(BACKFILL_PAGE),
    ).resolves.toMatchObject({ syncedCallCount: 0, skippedCallCount: 1 });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({ deletedAt: '2026-12-10T00:00:00.000Z' }),
    ]);
    expect(twenty.fake.list('callParticipants')).toEqual([]);
  });

  it('should give up without a retry when Allo refuses the search', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    allo.fake.answer({
      method: 'POST',
      path: SEARCH_PATH,
      respond: () =>
        Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 }),
    });

    await expect(
      alloBackfillCallsHandler(BACKFILL_PAGE),
    ).resolves.toMatchObject({ success: false });
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('HTTP 403'),
    );
  });

  it('should fail for a retry when Allo is rate limiting or down', async () => {
    allo.fake.answer({
      method: 'POST',
      path: SEARCH_PATH,
      respond: () =>
        Response.json(
          { error: { code: 'RATE_LIMIT_EXCEEDED' } },
          { status: 429 },
        ),
    });

    await expect(
      alloBackfillCallsHandler(BACKFILL_PAGE),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('should refuse a job without a page to import', async () => {
    await expect(
      alloBackfillCallsHandler({ ...BACKFILL_PAGE, page: 0 }),
    ).resolves.toEqual({ success: false, error: 'Invalid Allo backfill job' });
    expect(searchRequests).toEqual([]);
  });
});
