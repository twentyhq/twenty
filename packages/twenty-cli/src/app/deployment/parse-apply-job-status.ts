import { isArray, isString } from '@sniptt/guards';
import { MetadataSchema } from 'twenty-client-sdk/metadata';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { isInstalledApplicationChange } from '@/app/deployment/is-installed-application-change';
import { parseAppPlan } from '@/app/deployment/parse-app-plan';
import { readAppliedActions } from '@/app/deployment/read-applied-actions';
import { type ApplyJobStatus } from '@/app/deployment/types/apply-job-status.type';
import { CliError } from '@/output/cli-error';
import { isProgressPercentage } from '@/output/is-progress-percentage';

const isApplyStep = (
  value: unknown,
): value is MetadataSchema.ApplicationApplyStep =>
  isString(value) && value in MetadataSchema.enumApplicationApplyStep;

const isJobState = (value: unknown): value is MetadataSchema.JobState =>
  isString(value) && value in MetadataSchema.enumJobState;

export const parseApplyJobStatus = ({
  value,
  jobId,
  applicationUniversalIdentifier,
}: {
  value: unknown;
  jobId: string;
  applicationUniversalIdentifier: string;
}): ApplyJobStatus => {
  if (
    !isPlainObject(value) ||
    value.jobId !== jobId ||
    !isJobState(value.state) ||
    (isDefined(value.step) && !isApplyStep(value.step)) ||
    (isDefined(value.progress) && !isProgressPercentage(value.progress)) ||
    (isDefined(value.currentApplicationChange) &&
      !isInstalledApplicationChange(value.currentApplicationChange)) ||
    !isArray(value.appliedApplicationChanges) ||
    !value.appliedApplicationChanges.every(isInstalledApplicationChange) ||
    !isArray(value.unapprovedUninstalls) ||
    !value.unapprovedUninstalls.every(isInstalledApplicationChange)
  ) {
    throw new CliError({
      code: 'INVALID_RESPONSE',
      message:
        'The server did not return the status of the requested apply job.',
    });
  }

  const isSynced = isDefined(value.appliedActions);

  return {
    state: value.state,
    step: value.step ?? undefined,
    percentage: value.progress ?? undefined,
    currentApplicationChange: value.currentApplicationChange ?? undefined,
    appliedApplicationChanges: value.appliedApplicationChanges,
    isSynced,
    appliedActions: isSynced
      ? readAppliedActions({
          value: {
            applicationUniversalIdentifier,
            actions: value.appliedActions,
          },
          applicationUniversalIdentifier,
        })
      : undefined,
    unapprovedUninstalls: value.unapprovedUninstalls,
    unapprovedActions: parseAppPlan({
      value: {
        applicationUniversalIdentifier,
        actions: value.unapprovedActions,
      },
      applicationUniversalIdentifier,
    }),
  };
};
