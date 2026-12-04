// Mirrors buildApplicationLifecycleJobId on the server
const APPLICATION_LIFECYCLE_JOB_ID_PATTERN =
  /^(install|uninstall|upgrade)-application\./;

export const isApplicationLifecycleJobId = (jobId: string): boolean =>
  APPLICATION_LIFECYCLE_JOB_ID_PATTERN.test(jobId);
