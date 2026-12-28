import { isDefined } from 'twenty-shared/utils';

import { triggerApplyJob } from '@/app/deployment/trigger-apply-job';
import { type AppApplyPhase } from '@/app/deployment/types/app-apply-phase.type';
import { type ApplyJobStatus } from '@/app/deployment/types/apply-job-status.type';
import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';
import { waitForApplyJob } from '@/app/deployment/wait-for-apply-job';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { formatDataValue } from '@/data/format-data-value';
import { type Output } from '@/output/types/output.type';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';

const PROGRESS_VERB_BY_CHANGE_TYPE = {
  INSTALL: 'Installing',
  UPGRADE: 'Upgrading',
  UNINSTALL: 'Uninstalling',
  ENABLE_AUTO_UPGRADE: 'Turning on auto-upgrade for',
  DISABLE_AUTO_UPGRADE: 'Turning off auto-upgrade for',
} as const;

const PHASE_BY_STEP = {
  APPLICATION_INSTALLS: 'applicationInstalls',
  METADATA_SYNC: 'sync',
  APPLICATION_UNINSTALLS: 'applicationUninstalls',
} as const;

const formatJobProgress = ({
  step,
  currentApplicationChange,
}: ApplyJobStatus) => {
  if (!isDefined(step)) {
    return 'Waiting for the server to start applying…';
  }

  return isDefined(currentApplicationChange)
    ? `${PROGRESS_VERB_BY_CHANGE_TYPE[currentApplicationChange.type]} ${formatDataValue(currentApplicationChange.name)}…`
    : 'Synchronizing the app…';
};

// Returns undefined on a server that predates the apply job
export const applyAppInServerJob = async ({
  build,
  inferDeletionFromMissingEntities,
  approvedDeletionUniversalIdentifiers,
  appliedApplicationChanges,
  completePhase,
  fail,
  target,
  signal,
  output,
}: {
  build: ToolingBuild;
  inferDeletionFromMissingEntities: boolean | undefined;
  approvedDeletionUniversalIdentifiers: string[];
  appliedApplicationChanges: InstalledApplicationChange[];
  completePhase: (phase: AppApplyPhase) => void;
  fail: (error: unknown, phase: AppApplyPhase) => unknown;
  target: ResolvedTarget;
  signal: AbortSignal;
  output: Pick<Output, 'progress'>;
}): Promise<ApplyJobStatus | undefined> => {
  let phase: AppApplyPhase = 'start';

  try {
    const jobId = await triggerApplyJob({
      build,
      inferDeletionFromMissingEntities,
      approvedDeletionUniversalIdentifiers,
      target,
      signal,
    });

    if (!isDefined(jobId)) {
      return undefined;
    }

    const reportedChangeCount = appliedApplicationChanges.length;
    let lastProgress: string | undefined;

    return await waitForApplyJob({
      universalIdentifier: build.application.universalIdentifier,
      jobId,
      target,
      signal,
      onStatus: (status) => {
        const { step, percentage, state } = status;
        const message = formatJobProgress(status);
        const progress = `${message}${percentage ?? ''}`;

        appliedApplicationChanges.splice(
          reportedChangeCount,
          Infinity,
          ...status.appliedApplicationChanges,
        );

        if (isDefined(step)) {
          phase = PHASE_BY_STEP[step];
        }

        if (
          phase !== 'applicationInstalls' &&
          appliedApplicationChanges.some(({ type }) => type !== 'UNINSTALL')
        ) {
          completePhase('applicationInstalls');
        }

        if (status.isSynced) {
          completePhase('sync');
        }

        if (state === 'COMPLETED' && phase === 'applicationUninstalls') {
          completePhase('applicationUninstalls');
        }

        if (state !== 'COMPLETED' && progress !== lastProgress) {
          lastProgress = progress;
          output.progress({ message, percentage });
        }
      },
    });
  } catch (error) {
    throw fail(error, phase);
  }
};
