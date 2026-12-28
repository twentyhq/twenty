import { type ApplyApplicationJobStatusDTO } from 'src/engine/core-modules/application/application-development/dtos/apply-application-job-status.dto';
import { type ApplicationApplyProgress } from 'src/engine/core-modules/application/application-development/types/application-apply-progress.type';
import { type ApplyApplicationJobData } from 'src/engine/core-modules/application/application-development/types/apply-application-job-data.type';
import { type QueueJobDetails } from 'src/engine/core-modules/message-queue/drivers/interfaces/message-queue-driver.interface';
import { buildJobStatus } from 'src/engine/core-modules/message-queue/utils/build-job-status.util';

export const buildApplyApplicationJobStatus = ({
  jobId,
  job,
}: {
  jobId: string;
  job: QueueJobDetails<ApplyApplicationJobData>;
}): ApplyApplicationJobStatusDTO => {
  // A job that has not started yet has a progress of 0
  const { step, percentage, currentApplicationChange } = Object(
    job.progress,
  ) as Partial<ApplicationApplyProgress>;
  const { result } = job.data;

  return {
    ...buildJobStatus({ jobId, job }),
    progress: percentage,
    step,
    currentApplicationChange,
    appliedApplicationChanges: result?.appliedApplicationChanges ?? [],
    appliedActions: result?.appliedActions,
    unapprovedUninstalls: result?.unapprovedUninstalls ?? [],
    unapprovedActions: result?.unapprovedActions ?? [],
  };
};
