import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';
import { vi } from 'vitest';

type FakeQueuedJob = {
  logicFunctionUniversalIdentifier: string;
  jobId: string;
  payload: Record<string, unknown>;
  delayMs: number;
};

// Like Twenty: a jobId the queue still holds is accepted but starts nothing new
export const createFakeEnqueueJobs = () => {
  const queuedJobs: FakeQueuedJob[] = [];

  const enqueueJobs = vi.fn(async (input: EnqueueJobsInput) => {
    const jobs = (input.jobs ?? []).map((job, index) => ({
      logicFunctionUniversalIdentifier: input.logicFunctionUniversalIdentifier,
      jobId: job.jobId ?? `generated-${queuedJobs.length + index + 1}`,
      payload: job.payload ?? {},
      delayMs: input.delayMs ?? 0,
    }));

    queuedJobs.push(
      ...jobs.filter(
        (job) => !queuedJobs.some(({ jobId }) => jobId === job.jobId),
      ),
    );

    return { enqueued: true, jobs: jobs.map(({ jobId }) => ({ jobId })) };
  });

  return { enqueueJobs, queuedJobs };
};
