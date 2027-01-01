import { isNonEmptyString } from '@sniptt/guards';
import {
  type EnqueueJobsInput,
  type EnqueueJobsResult,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ALLO_LINK_PAST_CALLS_MAX_ATTEMPTS,
  ALLO_LINK_PAST_CALLS_RETRY_DELAY_MILLISECONDS,
} from 'src/constants/allo-link-past-calls.constant';
import { ALLO_LINK_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import alloLinkPastCallsOnPersonCreated from 'src/logic-functions/allo-link-past-calls-on-person-created';
import alloLinkPastCallsOnPersonUpdated from 'src/logic-functions/allo-link-past-calls-on-person-updated';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { type LinkablePerson } from 'src/logic-functions/services/allo-past-call-linking.service';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  mutation: vi.fn(),
  enqueueJobs: vi.fn<(input: EnqueueJobsInput) => Promise<EnqueueJobsResult>>(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueJobs: mocks.enqueueJobs,
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { alloLinkPastCallsHandler } =
  await import('src/logic-functions/handlers/allo-link-past-calls-handler');
const { alloLinkPastCallsJobHandler } =
  await import('src/logic-functions/handlers/allo-link-past-calls-job-handler');

const API_RATE_WINDOW_MILLISECONDS = 60_000;

const buildPerson = (index: number): LinkablePerson => ({
  id: `person-${String(index).padStart(3, '0')}`,
  phones: {
    primaryPhoneCallingCode: '+33',
    primaryPhoneNumber: `6${String(index).padStart(8, '0')}`,
    additionalPhones: [],
  },
});

const buildCaller = (index: number) => ({
  id: `inbound-caller-${String(index).padStart(3, '0')}`,
  callId: `call-${index}`,
  role: 'FROM',
  handle: `+336${String(index).padStart(8, '0')}`,
  personId: null,
  workspaceMemberId: null,
  call: { applicationId: 'application-1', direction: 'INBOUND' },
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const ENQUEUE_JOBS_RESULT: EnqueueJobsResult = {
  enqueued: true,
  logicFunctionUniversalIdentifier:
    ALLO_LINK_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  enqueuedJobsCount: 1,
  jobIds: [],
  jobs: [],
};

const buildPersonEvents = (people: LinkablePerson[]) => ({
  events: people.map((person) => ({ properties: { after: person } })),
});

const enqueuedJobs = () =>
  mocks.enqueueJobs.mock.calls.flatMap(([input]) =>
    (input.jobs ?? []).map((job) => ({
      payload: job.payload,
      delayMs: input.delayMs,
    })),
  );

describe('allo-link-past-calls triggers', () => {
  it('should run on every new person', () => {
    expect(
      alloLinkPastCallsOnPersonCreated.config.eventTriggerSettings,
    ).toEqual({
      on: 'recordEvent',
      objectUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
      action: 'created',
      batchMode: true,
    });
  });

  it("should run only when a person's phones change", () => {
    expect(
      alloLinkPastCallsOnPersonUpdated.config.eventTriggerSettings,
    ).toEqual({
      on: 'recordEvent',
      objectUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
      action: 'updated',
      watchedFieldUniversalIdentifiers: [
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.phones
          .universalIdentifier,
      ],
      batchMode: true,
    });
  });
});

describe('alloLinkPastCallsHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('should queue the people who have a phone number', async () => {
    mocks.enqueueJobs.mockResolvedValue(ENQUEUE_JOBS_RESULT);

    await alloLinkPastCallsHandler(
      buildPersonEvents([
        buildPerson(1),
        { id: 'person-without-phone', phones: { primaryPhoneNumber: '' } },
      ]),
    );

    expect(mocks.enqueueJobs).toHaveBeenCalledWith(
      expect.objectContaining({
        logicFunctionUniversalIdentifier:
          ALLO_LINK_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      }),
    );
    expect(enqueuedJobs()).toEqual([
      {
        payload: {
          chainId: expect.any(String),
          personIds: ['person-001'],
          attempt: 1,
        },
        delayMs: undefined,
      },
    ]);
  });

  it('should queue at most 200 people per job', async () => {
    mocks.enqueueJobs.mockResolvedValue(ENQUEUE_JOBS_RESULT);

    await alloLinkPastCallsHandler(
      buildPersonEvents(
        Array.from({ length: 201 }, (_, index) => buildPerson(index)),
      ),
    );

    expect(enqueuedJobs().map(({ payload }) => payload?.personIds)).toEqual([
      Array.from({ length: 200 }, (_, index) => buildPerson(index).id),
      ['person-200'],
    ]);
  });

  it('should queue nothing when no person has a phone number', async () => {
    await alloLinkPastCallsHandler(
      buildPersonEvents([{ id: 'person-without-phone', phones: null }]),
    );

    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('should ask for a retry when the job cannot be queued, so the person event is not dropped', async () => {
    mocks.enqueueJobs.mockRejectedValue(new Error('Queue unavailable'));

    await expect(
      alloLinkPastCallsHandler(buildPersonEvents([buildPerson(1)])),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });
});

describe('alloLinkPastCallsJobHandler', () => {
  const twenty = { fake: createFakeTwenty() };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('APPLICATION_ID', 'application-1');
    twenty.fake = createFakeTwenty();
    mocks.query.mockImplementation(twenty.fake.query);
    mocks.mutation.mockImplementation(twenty.fake.mutation);
    mocks.enqueueJobs.mockResolvedValue(ENQUEUE_JOBS_RESULT);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should refuse a malformed job', async () => {
    await expect(
      alloLinkPastCallsJobHandler({
        chainId: 'chain-1',
        personIds: [],
        attempt: 1,
      }),
    ).resolves.toEqual({
      success: false,
      error: 'Invalid Allo past call linking job',
    });
  });

  it('should try again after the API rate window when linking fails', async () => {
    twenty.fake.breakWith(new Error('Too Many Requests'));
    vi.spyOn(Math, 'random').mockReturnValue(0.123456);

    await expect(
      alloLinkPastCallsJobHandler({
        chainId: 'chain-1',
        personIds: ['person-001'],
        attempt: 2,
      }),
    ).resolves.toMatchObject({ success: false, nextAttempt: 3 });

    const [retry] = enqueuedJobs();

    expect(retry.payload).toEqual({
      chainId: 'chain-1',
      personIds: ['person-001'],
      attempt: 3,
    });
    // The metadata API takes delayMs as a GraphQL Int
    expect(Number.isInteger(retry.delayMs)).toBe(true);
    expect(retry.delayMs).toBeGreaterThanOrEqual(
      ALLO_LINK_PAST_CALLS_RETRY_DELAY_MILLISECONDS,
    );
    expect(retry.delayMs).toBeLessThan(
      2 * ALLO_LINK_PAST_CALLS_RETRY_DELAY_MILLISECONDS,
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledWith(
      expect.objectContaining({
        jobs: [
          expect.objectContaining({ jobId: 'allo-link-past-calls-chain-1-3' }),
        ],
      }),
    );
  });

  it('should stop rescheduling after the last attempt', async () => {
    twenty.fake.breakWith(new Error('Too Many Requests'));

    await expect(
      alloLinkPastCallsJobHandler({
        chainId: 'chain-1',
        personIds: ['person-001'],
        attempt: ALLO_LINK_PAST_CALLS_MAX_ATTEMPTS,
      }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('should link a full batch of people across several rate windows of a shared allowance', async () => {
    const people = Array.from({ length: 200 }, (_, index) =>
      buildPerson(index),
    );
    const clock = { now: 0, windowStart: -API_RATE_WINDOW_MILLISECONDS };
    const queue: { payload: Record<string, unknown>; runAt: number }[] = [];

    twenty.fake.seed({ collection: 'people', records: people });
    twenty.fake.seed({
      collection: 'callParticipants',
      records: people.map((_, index) => buildCaller(index)),
    });
    mocks.enqueueJobs.mockImplementation(async (input) => {
      (input.jobs ?? []).forEach((job) =>
        queue.push({
          payload: job.payload ?? {},
          runAt: clock.now + (input.delayMs ?? 0),
        }),
      );

      return ENQUEUE_JOBS_RESULT;
    });

    await alloLinkPastCallsHandler(buildPersonEvents(people));

    let attemptCount = 0;

    for (let job = queue.shift(); job !== undefined; job = queue.shift()) {
      clock.now = job.runAt;

      if (clock.now - clock.windowStart >= API_RATE_WINDOW_MILLISECONDS) {
        clock.windowStart = clock.now;
        // Other Allo work across workspaces spends part of each window
        twenty.fake.setApiAllowance(60);
      }

      attemptCount += 1;
      await alloLinkPastCallsJobHandler(job.payload);
    }

    expect(attemptCount).toBeGreaterThan(1);
    expect(attemptCount).toBeLessThanOrEqual(ALLO_LINK_PAST_CALLS_MAX_ATTEMPTS);
    expect(
      twenty.fake
        .list('callParticipants')
        .every((participant) => isNonEmptyString(participant.personId)),
    ).toBe(true);
    expect(twenty.fake.list('callTargets')).toHaveLength(200);
  });
});
