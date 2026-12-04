import {
  APPLICATION_LIFECYCLE_OPERATIONS,
  type ApplicationLifecycleOperation,
  buildApplicationLifecycleJobId,
} from 'src/engine/core-modules/application/application-install/utils/build-application-lifecycle-job-id.util';
import { getQueueJobIdPrefix } from 'src/engine/core-modules/message-queue/utils/get-queue-job-id-prefix.util';

export const parseApplicationLifecycleJobId = ({
  jobId,
  workspaceId,
}: {
  jobId: string;
  workspaceId: string;
}):
  | { operation: ApplicationLifecycleOperation; universalIdentifier: string }
  | undefined => {
  const jobIdPrefix = getQueueJobIdPrefix(jobId);

  for (const operation of APPLICATION_LIFECYCLE_OPERATIONS) {
    const operationPrefix = buildApplicationLifecycleJobId({
      operation,
      workspaceId,
      universalIdentifier: '',
    });

    if (
      jobIdPrefix.startsWith(operationPrefix) &&
      jobIdPrefix.length > operationPrefix.length
    ) {
      return {
        operation,
        universalIdentifier: jobIdPrefix.slice(operationPrefix.length),
      };
    }
  }

  return undefined;
};
