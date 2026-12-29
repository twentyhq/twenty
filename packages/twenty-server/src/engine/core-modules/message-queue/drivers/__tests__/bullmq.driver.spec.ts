import { type Job } from 'bullmq';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type WorkspaceQueueJobScope } from 'src/engine/core-modules/message-queue/drivers/interfaces/job-options.interface';
import { DEFAULT_JOB_PRIORITY } from 'src/engine/core-modules/message-queue/constants/default-job-priority.constant';
import { QUEUE_JOB_CHANGED_EVENT } from 'src/engine/core-modules/message-queue/constants/queue-job-changed-event.constant';
import { QUEUE_JOB_FAILED_EVENT } from 'src/engine/core-modules/message-queue/constants/queue-job-failed-event.constant';
import { BullMQDriver } from 'src/engine/core-modules/message-queue/drivers/bullmq.driver';
import {
  FAIR_REBASE_STEP,
  FAIR_TICKET_OFFSET,
  URGENT_FAIR_PRIORITY,
} from 'src/engine/core-modules/message-queue/drivers/fairness/fair-priority.constant';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import {
  MessageQueueException,
  MessageQueueExceptionCode,
} from 'src/engine/core-modules/message-queue/message-queue.exception';
import { JOB_LATENCY_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/job-latency-ms-bucket-boundaries.constant';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';

const mockGetJobs = jest.fn();
const mockGetRanges = jest.fn();
const mockGetJob = jest.fn();
const mockAdd = jest.fn();
const mockAddBulk = jest.fn();
const mockRunCommand = jest.fn().mockResolvedValue('');
const mockSetGlobalConcurrency = jest.fn();
const mockRemoveGlobalConcurrency = jest.fn();
const mockGetJobCountByTypes = jest.fn();
const mockTwentyConfigService = { get: jest.fn() };
const mockAllocateTickets = jest.fn();
const mockRecordDispatch = jest.fn();
const mockWorkerConstructor = jest
  .fn()
  .mockImplementation(() => ({ on: jest.fn() }));

jest.mock('bullmq', () => ({
  Queue: jest.fn().mockImplementation(() => ({
    getJobs: mockGetJobs,
    getRanges: mockGetRanges,
    getJob: mockGetJob,
    add: mockAdd,
    addBulk: mockAddBulk,
    setGlobalConcurrency: mockSetGlobalConcurrency,
    removeGlobalConcurrency: mockRemoveGlobalConcurrency,
    getJobCountByTypes: mockGetJobCountByTypes,
    client: Promise.resolve({ runCommand: mockRunCommand }),
    toKey: (jobId: string) => `bull:queue:${jobId}`,
  })),
  Worker: jest
    .fn()
    .mockImplementation((...args: unknown[]) => mockWorkerConstructor(...args)),
  UnrecoverableError: jest.requireActual('bullmq').UnrecoverableError,
  MetricsTime: { ONE_WEEK: 1 },
  PRIORITY_LIMIT: jest.requireActual('bullmq').PRIORITY_LIMIT,
}));

jest.mock('uuid', () => ({ v4: () => 'generated-uuid-000000000000000000000' }));

jest.mock(
  'src/engine/core-modules/message-queue/drivers/fairness/fair-ticket-allocator',
  () => ({
    FairTicketAllocator: jest.fn().mockImplementation(() => ({
      allocateTickets: mockAllocateTickets,
      recordDispatch: mockRecordDispatch,
    })),
  }),
);

const WAITING_JOB_ID = 'sync-catalog-ws-1-5c98b035-5b09-4550-a4fb-b52056c494d1';

const SYSTEM_JOB = { isSystemJob: true } as const;

const buildWorkspaceJobScope = (
  workspaceId: string,
): WorkspaceQueueJobScope => ({
  workspaceId,
  isWorkspaceJob: true,
});

describe('BullMQDriver deduplication', () => {
  const driver = new BullMQDriver(
    {} as never,
    { incrementCounterForEvent: jest.fn() } as never,
    mockTwentyConfigService as never,
    {} as never,
  );

  driver.register(MessageQueue.workspaceQueue);

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetRanges.mockResolvedValue([WAITING_JOB_ID]);
    mockAdd.mockImplementation(async (_name, _data, opts) => ({
      id: opts.jobId,
    }));
    mockAddBulk.mockImplementation(async (jobs) =>
      jobs.map((job: { opts: { jobId?: string } }, index: number) => ({
        id: job.opts.jobId ?? `auto-${index}`,
      })),
    );
  });

  describe.each([undefined, 0, 2])('job priority %s', (priority) => {
    it('without a fair ticket, uses the caller priority or the shared default to add', async () => {
      await driver.add(
        MessageQueue.workspaceQueue,
        'job',
        {},
        { ...SYSTEM_JOB, priority },
      );

      expect(mockAdd).toHaveBeenCalledWith(
        'job',
        {},
        expect.objectContaining({ priority: priority ?? DEFAULT_JOB_PRIORITY }),
      );
    });

    it('without a fair ticket, uses the caller priority or the shared default to bulkAdd', async () => {
      await driver.bulkAdd(
        MessageQueue.workspaceQueue,
        'job',
        [{ data: {}, ...SYSTEM_JOB }],
        { priority },
      );

      expect(mockAddBulk).toHaveBeenCalledWith([
        expect.objectContaining({
          opts: expect.objectContaining({
            priority: priority ?? DEFAULT_JOB_PRIORITY,
          }),
        }),
      ]);
    });
  });

  describe('add', () => {
    it('skips a job whose id prefix is already waiting', async () => {
      const jobId = await driver.add(
        MessageQueue.workspaceQueue,
        'job',
        {},
        { ...SYSTEM_JOB, id: 'sync-catalog-ws-1' },
      );

      expect(jobId).toBeUndefined();
      expect(mockAdd).not.toHaveBeenCalled();
    });

    it('suffixes the id so a finished job never blocks the next one', async () => {
      const jobId = await driver.add(
        MessageQueue.workspaceQueue,
        'job',
        {},
        { ...SYSTEM_JOB, id: 'install-application-ws-1-app-1' },
      );

      expect(jobId).toBe(
        'install-application-ws-1-app-1-generated-uuid-000000000000000000000',
      );
    });
  });

  describe('bulkAdd', () => {
    it('does not read the waiting jobs when no job carries an id', async () => {
      await driver.bulkAdd(MessageQueue.workspaceQueue, 'job', [
        { data: {}, ...SYSTEM_JOB },
        { data: {}, ...SYSTEM_JOB },
      ]);

      expect(mockGetRanges).not.toHaveBeenCalled();
      expect(mockAddBulk).toHaveBeenCalledTimes(1);
      expect(mockAddBulk.mock.calls[0][0]).toHaveLength(2);
    });

    it('reads the waiting jobs once and drops the jobs already waiting', async () => {
      mockGetRanges.mockResolvedValue([WAITING_JOB_ID, 'ws-1.exact-job-id']);

      const { jobs } = await driver.bulkAdd(
        MessageQueue.workspaceQueue,
        'job',
        [
          { data: {}, jobId: 'ws-1.exact-job-id', ...SYSTEM_JOB },
          { data: {}, jobId: 'sync-catalog-ws-1', ...SYSTEM_JOB },
          { data: {}, jobId: 'ws-1.new-job-id', ...SYSTEM_JOB },
          { data: {}, ...SYSTEM_JOB },
        ],
      );

      expect(mockGetRanges).toHaveBeenCalledTimes(1);
      expect(mockGetRanges).toHaveBeenCalledWith(
        ['waiting', 'paused', 'prioritized'],
        0,
        -1,
      );
      expect(mockGetJobs).not.toHaveBeenCalled();
      expect(
        mockAddBulk.mock.calls[0][0].map(
          (job: { opts: { jobId?: string } }) => job.opts.jobId,
        ),
      ).toEqual(['ws-1.new-job-id', 'generated-uuid-000000000000000000000']);
      expect(jobs.map(({ jobId }) => jobId)).toEqual([
        'ws-1.new-job-id',
        'generated-uuid-000000000000000000000',
      ]);
    });

    it('adds nothing when every job is already waiting', async () => {
      mockGetRanges.mockResolvedValue(['ws-1.exact-job-id']);

      const { jobs } = await driver.bulkAdd(
        MessageQueue.workspaceQueue,
        'job',
        [{ data: {}, jobId: 'ws-1.exact-job-id', ...SYSTEM_JOB }],
      );

      expect(jobs).toEqual([]);
      expect(mockAddBulk).not.toHaveBeenCalled();
    });

    it('skips the deduplication when told not to check duplicates based on prefix', async () => {
      await driver.bulkAdd(
        MessageQueue.workspaceQueue,
        'job',
        [{ data: {}, jobId: 'ws-1.exact-job-id', ...SYSTEM_JOB }],
        { doNotCheckDuplicatesBasedOnPrefix: true },
      );

      expect(mockGetRanges).not.toHaveBeenCalled();
      expect(mockAddBulk).toHaveBeenCalledTimes(1);
    });
  });
});

describe('BullMQDriver progress', () => {
  const driver = new BullMQDriver(
    {} as never,
    { recordHistogram: jest.fn() } as never,
    mockTwentyConfigService as never,
    {} as never,
  );

  driver.register(MessageQueue.workspaceQueue);

  it.each([0, 50, { completed: 5, total: 10 }])(
    'persists progress %p through BullMQ and exposes it in job snapshots',
    async (progress) => {
      const job: Pick<
        Job,
        | 'id'
        | 'name'
        | 'data'
        | 'opts'
        | 'timestamp'
        | 'progress'
        | 'updateProgress'
        | 'getState'
      > = {
        id: 'job-id',
        name: 'job',
        data: {},
        opts: {},
        timestamp: Date.now(),
        progress: 0,
        async updateProgress(updatedProgress: Job['progress']) {
          this.progress = updatedProgress;
        },
        getState: jest.fn().mockResolvedValue('active'),
      };
      const updateProgress = jest.spyOn(job, 'updateProgress');
      mockGetJob.mockResolvedValue(job);
      driver.work(MessageQueue.workspaceQueue, async (queueJob) => {
        await queueJob.updateProgress(progress);
      });
      const processor = mockWorkerConstructor.mock.calls[0][1];

      if (typeof processor !== 'function') {
        throw new Error('Worker processor was not registered');
      }

      await processor(job as Job);

      expect(updateProgress).toHaveBeenCalledWith(progress);
      const jobs = await driver.getJobs(MessageQueue.workspaceQueue, [
        'job-id',
      ]);

      expect(jobs['job-id']).toMatchObject({ state: 'active', progress });
    },
  );
});

describe('BullMQDriver scheduledAt', () => {
  const driver = new BullMQDriver(
    {} as never,
    { incrementCounterForEvent: jest.fn() } as never,
    mockTwentyConfigService as never,
    {} as never,
  );
  const timestamp = 1_788_000_000_000;

  driver.register(MessageQueue.workspaceQueue);

  beforeEach(() => {
    jest.clearAllMocks();
    mockAllocateTickets.mockResolvedValue(undefined);
    mockAddBulk.mockImplementation(async (jobs) =>
      jobs.map((job: { opts: { jobId?: string } }) => ({ id: job.opts.jobId })),
    );
  });

  it('stores the initial eligibility date in the job options', async () => {
    jest.setSystemTime(timestamp);

    const { jobs } = await driver.bulkAdd(
      MessageQueue.workspaceQueue,
      'job',
      [{ data: {}, ...SYSTEM_JOB }],
      { delay: 3_000, doNotCheckDuplicatesBasedOnPrefix: true },
    );

    expect(mockAddBulk).toHaveBeenCalledWith([
      expect.objectContaining({
        opts: expect.objectContaining({
          timestamp,
          delay: 3_000,
          scheduledAt: timestamp + 3_000,
        }),
      }),
    ]);
    expect(jobs.map(({ scheduledAt }) => scheduledAt)).toEqual([
      timestamp + 3_000,
    ]);
  });

  it.each([
    ['active', 0, undefined],
    ['delayed', 1, 30_000],
    ['completed', 2, 0],
  ])(
    'keeps the stored date of a %s job after %s retries',
    async (state, attemptsMade, currentDelay) => {
      mockGetJob.mockResolvedValue({
        id: 'job-id',
        data: {},
        opts: { delay: 500, scheduledAt: timestamp + 500 },
        delay: currentDelay,
        timestamp,
        attemptsMade,
        getState: jest.fn().mockResolvedValue(state),
      });

      const jobs = await driver.getJobs(MessageQueue.workspaceQueue, [
        'job-id',
      ]);

      expect(jobs['job-id']?.scheduledAt).toBe(timestamp + 500);
    },
  );

  it('derives the date of a job stored before scheduledAt from its insertion options', async () => {
    mockGetJob.mockResolvedValue({
      id: 'job-id',
      data: {},
      opts: { delay: 500 },
      delay: 30_000,
      timestamp,
      attemptsMade: 1,
      getState: jest.fn().mockResolvedValue('delayed'),
    });

    const jobs = await driver.getJobs(MessageQueue.workspaceQueue, ['job-id']);

    expect(jobs['job-id']?.scheduledAt).toBe(timestamp + 500);
  });
});

describe('BullMQDriver job change events', () => {
  const eventEmitter = { emit: jest.fn() };
  const driver = new BullMQDriver(
    {} as never,
    {
      recordHistogram: jest.fn(),
      incrementCounterForEvent: jest.fn(),
    } as never,
    mockTwentyConfigService as never,
    eventEmitter as never,
  );

  driver.register(MessageQueue.workspaceQueue);

  const getWorkerListener = (eventName: string) => {
    driver.work(MessageQueue.workspaceQueue, async () => {});
    const workerInstances = mockWorkerConstructor.mock.results;
    const worker = workerInstances[workerInstances.length - 1].value;
    const listener = worker.on.mock.calls.find(
      ([name]: [string, unknown]) => name === eventName,
    )?.[1];

    if (typeof listener !== 'function') {
      throw new Error(`No ${eventName} listener registered on the worker`);
    }

    return listener;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('forwards a progress update of a broadcast job as an active job change', () => {
    const onProgress = getWorkerListener('progress');

    onProgress(
      {
        id: 'job-id',
        data: {},
        opts: { broadcastTo: { workspaceId: 'workspace-id' } },
        attemptsMade: 0,
        progress: 40,
        timestamp: 1,
      },
      40,
    );

    expect(eventEmitter.emit).toHaveBeenCalledWith(QUEUE_JOB_CHANGED_EVENT, {
      queueName: MessageQueue.workspaceQueue,
      job: expect.objectContaining({
        id: 'job-id',
        state: 'active',
        progress: 40,
        broadcastTo: { workspaceId: 'workspace-id' },
      }),
    });
  });

  it('ignores progress updates of jobs without recipients', () => {
    const onProgress = getWorkerListener('progress');

    onProgress(
      {
        id: 'job-id',
        data: {},
        opts: {},
        attemptsMade: 0,
        progress: 40,
        timestamp: 1,
      },
      40,
    );

    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  const getFailedJobListeners = () => {
    driver.work(MessageQueue.workspaceQueue, async () => {});
    const workerInstances = mockWorkerConstructor.mock.results;
    const worker = workerInstances[workerInstances.length - 1].value;

    return worker.on.mock.calls
      .filter(([name]: [string, unknown]) => name === 'failed')
      .map(([, listener]: [string, (...args: unknown[]) => void]) => listener);
  };

  const failedJob = {
    id: 'job-id',
    name: 'LogicFunctionTriggerJob',
    data: { logicFunctionId: 'logic-function-id' },
    opts: {},
    attemptsMade: 2,
    timestamp: 1,
  };

  it('reports a job that failed for good', () => {
    const job = { ...failedJob, finishedOn: 2 };
    const error = new Error('job stalled more than allowable limit');

    error.name = 'UnrecoverableError';

    for (const onFailed of getFailedJobListeners()) {
      onFailed(job, error);
    }

    expect(eventEmitter.emit).toHaveBeenCalledWith(QUEUE_JOB_FAILED_EVENT, {
      queueName: MessageQueue.workspaceQueue,
      job: {
        id: 'job-id',
        name: 'LogicFunctionTriggerJob',
        data: { logicFunctionId: 'logic-function-id' },
        attemptsMade: 2,
      },
      error: {
        name: 'UnrecoverableError',
        message: 'job stalled more than allowable limit',
      },
    });
  });

  it('does not report a failed attempt that will be retried', () => {
    for (const onFailed of getFailedJobListeners()) {
      onFailed(failedJob, new Error('Lambda unreachable'));
    }

    expect(eventEmitter.emit).not.toHaveBeenCalledWith(
      QUEUE_JOB_FAILED_EVENT,
      expect.anything(),
    );
  });
});

describe('BullMQDriver queue wait metric', () => {
  const recordHistogram = jest.fn();
  const driver = new BullMQDriver(
    {} as never,
    { recordHistogram } as never,
    mockTwentyConfigService as never,
    {} as never,
  );

  driver.register(MessageQueue.workflowQueue);

  const processJob = async (
    job: Pick<Job, 'opts' | 'timestamp' | 'attemptsStarted'>,
  ) => {
    jest.clearAllMocks();
    driver.work(MessageQueue.workflowQueue, jest.fn());
    const processor = mockWorkerConstructor.mock.calls[0][1];

    if (typeof processor !== 'function') {
      throw new Error('Worker processor was not registered');
    }

    await processor({
      id: 'job-id',
      name: 'job',
      data: {},
      updateData: jest.fn(),
      updateProgress: jest.fn(),
      ...job,
    });
  };

  beforeAll(() => {
    jest.setSystemTime(1_700_000_000_000);
  });

  it('records the wait net of the scheduled delay', async () => {
    await processJob({
      opts: { delay: 60_000 },
      timestamp: Date.now() - 62_000,
      attemptsStarted: 1,
    });

    expect(recordHistogram).toHaveBeenCalledWith(
      expect.objectContaining({
        key: MetricsKeys.JobLatencyMs,
        value: 2_000,
        attributes: { queue: MessageQueue.workflowQueue, job_name: 'job' },
      }),
    );
  });

  it('records no wait for a job picked up before its scheduled delay elapsed', async () => {
    await processJob({
      opts: { delay: 60_000 },
      timestamp: Date.now() - 30_000,
      attemptsStarted: 1,
    });

    expect(recordHistogram).toHaveBeenCalledWith(
      expect.objectContaining({ key: MetricsKeys.JobLatencyMs, value: 0 }),
    );
  });

  it('does not sample the wait of a re-run after a retry or a stall', async () => {
    await processJob({
      opts: {},
      timestamp: Date.now() - 120_000,
      attemptsStarted: 2,
    });

    expect(recordHistogram).not.toHaveBeenCalledWith(
      expect.objectContaining({ key: MetricsKeys.JobLatencyMs }),
    );
  });

  it('records the job duration', async () => {
    await processJob({
      opts: {},
      timestamp: Date.now(),
      attemptsStarted: 1,
    });

    const durationCalls = recordHistogram.mock.calls.filter(
      ([options]) => options.key === MetricsKeys.JobDurationMs,
    );

    expect(durationCalls).toHaveLength(1);
    expect(durationCalls[0][0]).toEqual({
      key: MetricsKeys.JobDurationMs,
      value: expect.any(Number),
      unit: 'ms',
      attributes: { queue: MessageQueue.workflowQueue, job_name: 'job' },
      bucketBoundaries: JOB_LATENCY_MS_BUCKET_BOUNDARIES,
    });
    expect(durationCalls[0][0].value).toBeGreaterThanOrEqual(0);
  });
});

describe('BullMQDriver queue job count gauges', () => {
  const createMultiObservableGauge = jest.fn();
  const driver = new BullMQDriver(
    {} as never,
    { createMultiObservableGauge } as never,
    mockTwentyConfigService as never,
    {} as never,
  );

  driver.register(MessageQueue.workflowQueue);

  const collectGauge = async (metricName: string) => {
    const gauge = createMultiObservableGauge.mock.calls
      .map(([options]) => options)
      .find((options) => options.metricName === metricName);

    if (!gauge) {
      throw new Error(`Gauge ${metricName} was not registered`);
    }

    return gauge.callback();
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetJobCountByTypes.mockImplementation(async (...types: string[]) =>
      types.includes('delayed') ? 7 : 3,
    );
    driver.onModuleInit();
  });

  it('reports the runnable backlog without the delayed jobs', async () => {
    await expect(
      collectGauge('twenty_queue_jobs_waiting_total'),
    ).resolves.toEqual([
      { value: 3, attributes: { queue: MessageQueue.workflowQueue } },
    ]);

    expect(mockGetJobCountByTypes).toHaveBeenCalledWith(
      'waiting',
      'prioritized',
      'paused',
      'waiting-children',
    );
  });

  it('reports the delayed jobs on their own gauge', async () => {
    await expect(
      collectGauge('twenty_queue_jobs_delayed_total'),
    ).resolves.toEqual([
      { value: 7, attributes: { queue: MessageQueue.workflowQueue } },
    ]);

    expect(mockGetJobCountByTypes).toHaveBeenCalledWith('delayed');
  });

  it('reports the jobs being processed on their own gauge', async () => {
    await expect(
      collectGauge('twenty_queue_jobs_active_total'),
    ).resolves.toEqual([
      { value: 3, attributes: { queue: MessageQueue.workflowQueue } },
    ]);

    expect(mockGetJobCountByTypes).toHaveBeenCalledWith('active');
  });
});

describe('BullMQDriver worker capacity gauges', () => {
  const NOW = 1_000_000;
  const createMultiObservableGauge = jest.fn();
  const driver = new BullMQDriver(
    {} as never,
    { createMultiObservableGauge } as never,
    mockTwentyConfigService as never,
    {} as never,
  );

  driver.register(MessageQueue.workflowQueue);
  driver.register(MessageQueue.recordExportQueue);
  driver.register(MessageQueue.webhookQueue);

  const collectGauge = async (metricName: string) => {
    const gauge = createMultiObservableGauge.mock.calls
      .map(([options]) => options)
      .find((options) => options.metricName === metricName);

    if (!gauge) {
      throw new Error(`Gauge ${metricName} was not registered`);
    }

    return gauge.callback();
  };

  beforeAll(() => {
    driver.work(MessageQueue.workflowQueue, jest.fn(), { concurrency: 20 });
    driver.work(MessageQueue.recordExportQueue, jest.fn(), {
      concurrency: 1,
      globalConcurrency: 2,
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
    mockGetJobs.mockResolvedValue([]);
    driver.onModuleInit();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reports the concurrency of the queues this process works on', async () => {
    await expect(
      collectGauge('twenty_queue_worker_concurrency'),
    ).resolves.toEqual([
      { value: 20, attributes: { queue: MessageQueue.workflowQueue } },
      { value: 1, attributes: { queue: MessageQueue.recordExportQueue } },
    ]);
  });

  it('reports the global concurrency only for the queues that set one', async () => {
    await expect(
      collectGauge('twenty_queue_global_concurrency'),
    ).resolves.toEqual([
      { value: 2, attributes: { queue: MessageQueue.recordExportQueue } },
    ]);
  });

  it('reports how long the next job to start has been waiting', async () => {
    mockGetJobs.mockResolvedValue([
      { timestamp: NOW - 9_000, opts: { delay: 2_000 }, attemptsStarted: 0 },
    ]);

    await expect(
      collectGauge('twenty_queue_head_job_wait_ms'),
    ).resolves.toEqual([
      { value: 7_000, attributes: { queue: MessageQueue.workflowQueue } },
      { value: 7_000, attributes: { queue: MessageQueue.recordExportQueue } },
    ]);

    expect(mockGetJobs).toHaveBeenCalledWith(
      ['waiting', 'paused', 'prioritized'],
      0,
      0,
      true,
    );
  });

  it('measures the waiting list head before an older prioritized job', async () => {
    mockGetJobs.mockResolvedValue([
      { timestamp: NOW - 30_000, opts: {}, attemptsStarted: 0 },
      { timestamp: NOW - 600_000, opts: {}, attemptsStarted: 0 },
    ]);

    await expect(
      collectGauge('twenty_queue_head_job_wait_ms'),
    ).resolves.toEqual([
      { value: 30_000, attributes: { queue: MessageQueue.workflowQueue } },
      { value: 30_000, attributes: { queue: MessageQueue.recordExportQueue } },
    ]);
  });

  it('reports no wait when no job waits or the head job already ran once', async () => {
    mockGetJobs
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { timestamp: NOW - 60_000, opts: {}, attemptsStarted: 1 },
      ]);

    await expect(
      collectGauge('twenty_queue_head_job_wait_ms'),
    ).resolves.toEqual([
      { value: 0, attributes: { queue: MessageQueue.workflowQueue } },
      { value: 0, attributes: { queue: MessageQueue.recordExportQueue } },
    ]);
  });
});

describe('BullMQDriver global concurrency', () => {
  const driver = new BullMQDriver(
    {} as never,
    {} as never,
    mockTwentyConfigService as never,
    {} as never,
  );

  driver.register(MessageQueue.recordExportQueue);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sets the global concurrency when the queue declares one', () => {
    driver.work(MessageQueue.recordExportQueue, jest.fn(), {
      globalConcurrency: 2,
    });

    expect(mockSetGlobalConcurrency).toHaveBeenCalledWith(2);
    expect(mockRemoveGlobalConcurrency).not.toHaveBeenCalled();
  });

  it('removes the global concurrency when the queue declares none', () => {
    driver.work(MessageQueue.recordExportQueue, jest.fn(), {});

    expect(mockRemoveGlobalConcurrency).toHaveBeenCalledTimes(1);
    expect(mockSetGlobalConcurrency).not.toHaveBeenCalled();
  });
});

describe('BullMQDriver fair tickets', () => {
  const incrementCounterForEvent = jest.fn();
  const driver = new BullMQDriver(
    {} as never,
    { incrementCounterForEvent } as never,
    { get: jest.fn() } as never,
    {} as never,
  );

  driver.register(MessageQueue.workspaceQueue);

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetRanges.mockResolvedValue([]);
    mockAdd.mockImplementation(async (_name, _data, opts) => ({
      id: opts.jobId,
    }));
    mockAddBulk.mockImplementation(async (jobs) =>
      jobs.map((job: { opts: { jobId?: string } }, index: number) => ({
        id: job.opts.jobId ?? `auto-${index}`,
      })),
    );
  });

  it('ranks a job by the ticket of its workspace', async () => {
    mockAllocateTickets.mockResolvedValue({
      base: FAIR_REBASE_STEP,
      tickets: [{ tag: 7, weight: 1 }],
    });

    await driver.add(
      MessageQueue.workspaceQueue,
      'job',
      {},
      buildWorkspaceJobScope('ws-1'),
    );

    expect(mockAllocateTickets).toHaveBeenCalledWith({
      queueName: MessageQueue.workspaceQueue,
      requests: [{ groupKeys: ['workspace:ws-1'], jobCount: 1 }],
    });
    expect(mockAdd).toHaveBeenCalledWith(
      'job',
      {},
      expect.objectContaining({
        priority: FAIR_TICKET_OFFSET + 7,
        fairBase: FAIR_REBASE_STEP,
      }),
    );
  });

  it('adds the application group key for a job of an installed application', async () => {
    mockAllocateTickets.mockResolvedValue({
      base: 0,
      tickets: [{ tag: 0, weight: 1 }],
    });

    await driver.add(
      MessageQueue.workspaceQueue,
      'job',
      {},
      { workspaceId: 'ws-1', applicationUniversalIdentifier: 'app-1' },
    );

    expect(mockAllocateTickets).toHaveBeenCalledWith({
      queueName: MessageQueue.workspaceQueue,
      requests: [
        { groupKeys: ['workspace:ws-1', 'application:app-1'], jobCount: 1 },
      ],
    });
  });

  it('adds the application group key for a job of the standard application', async () => {
    mockAllocateTickets.mockResolvedValue({
      base: 0,
      tickets: [{ tag: 0, weight: 1 }],
    });

    await driver.add(
      MessageQueue.workspaceQueue,
      'job',
      {},
      {
        workspaceId: 'ws-1',
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      },
    );

    expect(mockAllocateTickets).toHaveBeenCalledWith({
      queueName: MessageQueue.workspaceQueue,
      requests: [
        {
          groupKeys: [
            'workspace:ws-1',
            `application:${TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER}`,
          ],
          jobCount: 1,
        },
      ],
    });
  });

  it('ranks a system job on the system group', async () => {
    mockAllocateTickets.mockResolvedValue({
      base: 0,
      tickets: [{ tag: 0, weight: 1 }],
    });

    await driver.add(MessageQueue.workspaceQueue, 'job', {}, SYSTEM_JOB);

    expect(mockAllocateTickets).toHaveBeenCalledWith({
      queueName: MessageQueue.workspaceQueue,
      requests: [{ groupKeys: ['system'], jobCount: 1 }],
    });
  });

  it('appends the additional group keys to the keys of the scope', async () => {
    mockAllocateTickets.mockResolvedValue({
      base: 0,
      tickets: [{ tag: 0, weight: 1 }],
    });

    await driver.add(
      MessageQueue.workspaceQueue,
      'job',
      {},
      {
        ...buildWorkspaceJobScope('ws-1'),
        fairnessGroupKeys: ['integration:slack'],
      },
    );

    expect(mockAllocateTickets).toHaveBeenCalledWith({
      queueName: MessageQueue.workspaceQueue,
      requests: [
        { groupKeys: ['workspace:ws-1', 'integration:slack'], jobCount: 1 },
      ],
    });
  });

  it('allocates one ticket per group of a bulk and spaces its jobs by the weight', async () => {
    mockAllocateTickets.mockResolvedValue({
      base: 0,
      tickets: [
        { tag: 10, weight: 0.5 },
        { tag: 0, weight: 1 },
      ],
    });

    await driver.bulkAdd(MessageQueue.workspaceQueue, 'job', [
      { data: {}, ...buildWorkspaceJobScope('ws-1') },
      { data: {}, ...buildWorkspaceJobScope('ws-2') },
      { data: {}, ...buildWorkspaceJobScope('ws-1') },
    ]);

    expect(mockAllocateTickets).toHaveBeenCalledWith({
      queueName: MessageQueue.workspaceQueue,
      requests: [
        { groupKeys: ['workspace:ws-1'], jobCount: 2 },
        { groupKeys: ['workspace:ws-2'], jobCount: 1 },
      ],
    });
    expect(
      mockAddBulk.mock.calls[0][0].map(
        ({ opts }: { opts: { priority: number } }) => opts.priority,
      ),
    ).toEqual([
      FAIR_TICKET_OFFSET + 10,
      FAIR_TICKET_OFFSET,
      FAIR_TICKET_OFFSET + 12,
    ]);
  });

  it('keeps priority 1 ahead of the fair tickets while still charging its group keys', async () => {
    mockAllocateTickets.mockResolvedValue({
      base: 0,
      tickets: [{ tag: 7, weight: 1 }],
    });

    await driver.add(
      MessageQueue.workspaceQueue,
      'job',
      { workspaceId: 'ws-1' },
      { ...buildWorkspaceJobScope('ws-1'), priority: URGENT_FAIR_PRIORITY },
    );

    expect(mockAllocateTickets).toHaveBeenCalledTimes(1);
    expect(mockAdd).toHaveBeenCalledWith(
      'job',
      { workspaceId: 'ws-1' },
      expect.objectContaining({ priority: URGENT_FAIR_PRIORITY }),
    );
  });

  it('keeps the static priority and counts a fallback when no ticket comes back', async () => {
    mockAllocateTickets.mockResolvedValue(undefined);

    await driver.add(
      MessageQueue.workspaceQueue,
      'job',
      {},
      { ...buildWorkspaceJobScope('ws-1'), priority: 4 },
    );

    expect(mockAdd).toHaveBeenCalledWith(
      'job',
      {},
      expect.objectContaining({ priority: 4 }),
    );
    expect(incrementCounterForEvent).toHaveBeenCalledWith(
      expect.objectContaining({ key: MetricsKeys.JobFairTagFallback }),
    );
  });

  it('leaves a delayed job on its static priority without charging a clock', async () => {
    await driver.add(
      MessageQueue.workspaceQueue,
      'job',
      {},
      { ...buildWorkspaceJobScope('ws-1'), delay: 1_000, priority: 4 },
    );

    expect(mockAllocateTickets).not.toHaveBeenCalled();
    expect(mockAdd).toHaveBeenCalledWith(
      'job',
      {},
      expect.objectContaining({ delay: 1_000, priority: 4 }),
    );
  });
});

describe('BullMQDriver fair dispatch', () => {
  const processJob = async () => {
    const driver = new BullMQDriver(
      {} as never,
      { recordHistogram: jest.fn() } as never,
      { get: jest.fn() } as never,
      {} as never,
    );

    driver.register(MessageQueue.workflowQueue);
    jest.clearAllMocks();
    driver.work(MessageQueue.workflowQueue, jest.fn());
    const processor = mockWorkerConstructor.mock.calls[0][1];

    if (typeof processor !== 'function') {
      throw new Error('Worker processor was not registered');
    }

    await processor({
      id: 'job-id',
      name: 'job',
      data: {},
      opts: {},
      timestamp: Date.now(),
      attemptsStarted: 1,
      updateData: jest.fn(),
      updateProgress: jest.fn(),
    });
  };

  it('records the dispatch of a job', async () => {
    await processJob();

    expect(mockRecordDispatch).toHaveBeenCalledWith({
      queueName: MessageQueue.workflowQueue,
      jobId: 'job-id',
    });
  });
});

describe('BullMQDriver job size limit', () => {
  const MAX_JOB_SIZE_BYTES = 2048;
  const SMALL_DATA = { workspaceId: 'ws-1' };
  const LARGE_DATA = { workspaceId: 'ws-1', blob: 'x'.repeat(4096) };

  const buildDriver = () => {
    const configValues: Record<string, unknown> = {
      JOB_QUEUE_MAX_JOB_SIZE_BYTES: MAX_JOB_SIZE_BYTES,
    };
    const metricsService = {
      incrementCounterForEvent: jest.fn(),
      recordHistogram: jest.fn(),
    };
    const driver = new BullMQDriver(
      {} as never,
      metricsService as never,
      { get: (key: string) => configValues[key] } as never,
      {} as never,
    );

    driver.register(MessageQueue.workspaceQueue);

    return { driver, metricsService };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockAllocateTickets.mockResolvedValue(undefined);
    mockAdd.mockResolvedValue({ id: 'job-id' });
    mockAddBulk.mockImplementation(async (jobs: unknown[]) =>
      jobs.map((_, index) => ({ id: `job-${index}` })),
    );
  });

  it('refuses the whole batch before adding when a job is too large', async () => {
    const { driver } = buildDriver();

    await expect(
      driver.bulkAdd(MessageQueue.workspaceQueue, 'job', [
        { data: SMALL_DATA, ...buildWorkspaceJobScope('ws-1') },
        { data: LARGE_DATA, ...buildWorkspaceJobScope('ws-1') },
      ]),
    ).rejects.toMatchObject({
      code: MessageQueueExceptionCode.JOB_TOO_LARGE,
      details: { index: 1, maxBytes: MAX_JOB_SIZE_BYTES },
    });
    expect(mockAddBulk).not.toHaveBeenCalled();
    expect(mockAllocateTickets).not.toHaveBeenCalled();
  });

  it('reports the index of the oversized job in the caller batch', async () => {
    const { driver } = buildDriver();

    mockGetRanges.mockResolvedValue(['waiting-job']);

    await expect(
      driver.bulkAdd(MessageQueue.workspaceQueue, 'job', [
        {
          data: SMALL_DATA,
          jobId: 'waiting-job',
          ...buildWorkspaceJobScope('ws-1'),
        },
        { data: LARGE_DATA, ...buildWorkspaceJobScope('ws-1') },
      ]),
    ).rejects.toMatchObject({ details: { index: 1 } });
  });

  it('refuses a single job that is too large', async () => {
    const { driver } = buildDriver();

    await expect(
      driver.add(
        MessageQueue.workspaceQueue,
        'job',
        LARGE_DATA,
        buildWorkspaceJobScope('ws-1'),
      ),
    ).rejects.toBeInstanceOf(MessageQueueException);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('counts the refusal of a job that is too large', async () => {
    const { driver, metricsService } = buildDriver();

    await expect(
      driver.add(
        MessageQueue.workspaceQueue,
        'job',
        LARGE_DATA,
        buildWorkspaceJobScope('ws-1'),
      ),
    ).rejects.toBeInstanceOf(MessageQueueException);
    expect(metricsService.incrementCounterForEvent).toHaveBeenCalledWith({
      key: MetricsKeys.JobMemoryLimitRefused,
      attributes: {
        queue: MessageQueue.workspaceQueue,
        job_name: 'job',
        reason: 'size',
      },
      shouldStoreInCache: false,
    });
  });

  it('fails a job permanently when it enqueues a job that is too large', async () => {
    const { driver } = buildDriver();

    driver.work(MessageQueue.workspaceQueue, async () => {
      throw new MessageQueueException(
        'too large',
        MessageQueueExceptionCode.JOB_TOO_LARGE,
        { index: 0, sizeBytes: 4096, maxBytes: MAX_JOB_SIZE_BYTES },
      );
    });

    const processor = mockWorkerConstructor.mock.calls[0][1];

    if (typeof processor !== 'function') {
      throw new Error('Worker processor was not registered');
    }

    await expect(
      processor({
        id: 'job-id',
        name: 'job',
        data: {},
        opts: {},
        timestamp: Date.now(),
      } as Job),
    ).rejects.toBeInstanceOf(jest.requireActual('bullmq').UnrecoverableError);
  });

  it('lets the job retry when it is refused for memory', async () => {
    const { driver } = buildDriver();

    driver.work(MessageQueue.workspaceQueue, async () => {
      throw new MessageQueueException(
        'memory limit',
        MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
        {
          requestedBytes: 100,
          availableBytes: 0,
          refusedGroupKeys: ['workspace:ws-1'],
        },
      );
    });

    const processor = mockWorkerConstructor.mock.calls[0][1];

    if (typeof processor !== 'function') {
      throw new Error('Worker processor was not registered');
    }

    await expect(
      processor({
        id: 'job-id',
        name: 'job',
        data: {},
        opts: {},
        timestamp: Date.now(),
      } as Job),
    ).rejects.toBeInstanceOf(MessageQueueException);
  });
});
