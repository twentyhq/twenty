import { isNonEmptyString } from '@sniptt/guards';
import { setTimeout as delay } from 'node:timers/promises';
import { isDefined } from 'twenty-shared/utils';

import { APP_APPLY } from '@/app/deployment/constants/app-apply.constant';
import { INSTALLED_APPLICATION_CHANGE_SELECTION } from '@/app/deployment/constants/installed-application-change-selection.constant';
import { parseApplyJobStatus } from '@/app/deployment/parse-apply-job-status';
import { type ApplyJobStatus } from '@/app/deployment/types/apply-job-status.type';
import { formatDataValue } from '@/data/format-data-value';
import { CliError } from '@/output/cli-error';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';
import { createMetadataClient } from '@/transport/metadata/create-metadata-client';

const VERB_BY_CHANGE_TYPE = {
  INSTALL: 'install',
  UPGRADE: 'upgrade',
  UNINSTALL: 'uninstall',
  ENABLE_AUTO_UPGRADE: 'turn on auto-upgrade for',
  DISABLE_AUTO_UPGRADE: 'turn off auto-upgrade for',
} as const;

const createJobFailure = ({
  status: { currentApplicationChange: change },
  failedReason,
}: {
  status: ApplyJobStatus;
  failedReason: string | null | undefined;
}) => {
  const reason = isNonEmptyString(failedReason)
    ? failedReason
    : 'The apply job failed.';

  return new CliError({
    code: 'APPLY_FAILED',
    message: isDefined(change)
      ? `Could not ${VERB_BY_CHANGE_TYPE[change.type]} ${formatDataValue(change.name)}: ${reason}`
      : reason,
    details: isDefined(change)
      ? { universalIdentifier: change.universalIdentifier }
      : undefined,
  });
};

export const waitForApplyJob = async ({
  universalIdentifier,
  jobId,
  target,
  signal,
  onStatus,
}: {
  universalIdentifier: string;
  jobId: string;
  target: ResolvedTarget;
  signal: AbortSignal;
  onStatus: (status: ApplyJobStatus) => void;
}): Promise<ApplyJobStatus> => {
  const client = createMetadataClient({ target, signal });
  const deadline = Date.now() + APP_APPLY.JOB_TIMEOUT_MILLISECONDS;

  while (Date.now() < deadline) {
    const data = await client.query({
      __name: 'FindApplyApplicationJobStatus',
      findApplyApplicationJobStatus: {
        __args: { universalIdentifier, jobId },
        jobId: true,
        state: true,
        failedReason: true,
        progress: true,
        step: true,
        currentApplicationChange: INSTALLED_APPLICATION_CHANGE_SELECTION,
        appliedApplicationChanges: INSTALLED_APPLICATION_CHANGE_SELECTION,
        appliedActions: true,
        unapprovedUninstalls: INSTALLED_APPLICATION_CHANGE_SELECTION,
        unapprovedActions: true,
      },
    });
    const value = data?.findApplyApplicationJobStatus;
    const status = parseApplyJobStatus({
      value,
      jobId,
      applicationUniversalIdentifier: universalIdentifier,
    });

    onStatus(status);

    if (status.state === 'FAILED') {
      throw createJobFailure({ status, failedReason: value?.failedReason });
    }

    if (status.state === 'COMPLETED') {
      return status;
    }

    await delay(APP_APPLY.JOB_POLL_INTERVAL_MILLISECONDS, undefined, {
      signal,
    });
  }

  throw new CliError({
    code: 'TIMEOUT',
    message: `The apply job was still running after ${APP_APPLY.JOB_TIMEOUT_MILLISECONDS / 60_000} minutes.`,
    hint: 'It goes on in the background. Run twenty app plan to see what is left before applying again.',
  });
};
