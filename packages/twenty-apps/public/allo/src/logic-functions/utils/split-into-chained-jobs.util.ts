export const splitIntoChainedJobs = <TPayload>({
  jobName,
  chainId,
  attempt,
  recordIds,
  recordsPerJob,
  buildPayload,
}: {
  jobName: string;
  chainId: string;
  attempt: number;
  recordIds: string[];
  recordsPerJob: number;
  buildPayload: (chunk: { chainId: string; recordIds: string[] }) => TPayload;
}): { jobId: string; payload: TPayload }[] => {
  const jobs = [];

  for (let start = 0; start < recordIds.length; start += recordsPerJob) {
    const chunkChainId = start === 0 ? chainId : `${chainId}-${start}`;

    jobs.push({
      // The attempt in the id keeps a retried job from scheduling a second chain
      jobId: `${jobName}-${chunkChainId}-${attempt}`,
      payload: buildPayload({
        chainId: chunkChainId,
        recordIds: recordIds.slice(start, start + recordsPerJob),
      }),
    });
  }

  return jobs;
};
