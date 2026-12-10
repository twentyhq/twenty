import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';

export type EnqueueJobs = (input: EnqueueJobsInput) => Promise<unknown>;
