type ChainedPersonJobPayload = {
  chainId: string;
  personIds: string[];
  attempt: number;
};

export const splitIntoChainedPersonJobs = <
  TPayload extends ChainedPersonJobPayload,
>({
  jobName,
  peoplePerJob,
  payload,
}: {
  jobName: string;
  peoplePerJob: number;
  payload: TPayload;
}): { jobId: string; payload: TPayload }[] => {
  const jobs = [];

  for (let start = 0; start < payload.personIds.length; start += peoplePerJob) {
    const chainId =
      start === 0 ? payload.chainId : `${payload.chainId}-${start}`;

    jobs.push({
      // The attempt in the id keeps a retried job from scheduling a second chain
      jobId: `${jobName}-${chainId}-${payload.attempt}`,
      payload: {
        ...payload,
        chainId,
        personIds: payload.personIds.slice(start, start + peoplePerJob),
      },
    });
  }

  return jobs;
};
