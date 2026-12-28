import { isNonEmptyArray } from 'twenty-shared/utils';

import {
  type AppApplyOutcome,
  type AppApplyPhase,
} from '@/app/deployment/types/app-apply-phase.type';
import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';
import { type AppUploadProgress } from '@/app/deployment/types/app-upload-progress.type';
import { withPhaseDetails } from '@/app/deployment/with-phase-details';
import { CliError } from '@/output/cli-error';
import { toCliError } from '@/output/to-cli-error';
import { type CliErrorCode } from '@/output/types/cli-error-code.type';

const REJECTED_BEFORE_EXECUTION_CODES = new Set<CliErrorCode>([
  'AUTH_REQUIRED',
  'PERMISSION_DENIED',
]);

const LOCAL_FAILURE_CODES = new Set<CliErrorCode>([
  'SNAPSHOT_INVALID',
  'TOOLING_UNSUPPORTED',
]);

const REFUSED_START_CODES = new Set<CliErrorCode>([
  'GRAPHQL_ERROR',
  'APPLY_FAILED',
]);

const getOutcome = ({
  phase,
  code,
  upload,
}: {
  phase: AppApplyPhase;
  code: CliErrorCode;
  upload: AppUploadProgress;
}): AppApplyOutcome => {
  if (phase === 'start' && REFUSED_START_CODES.has(code)) {
    return 'not-started';
  }

  if (phase === 'build' || phase === 'preview' || phase === 'confirmation') {
    return 'not-started';
  }

  if (phase === 'deferredOperations') {
    return 'applied';
  }

  if (phase === 'applicationUninstalls') {
    return 'partial';
  }

  if (phase === 'upload' && upload.fileCount > 0) {
    return 'partial';
  }

  if (phase === 'upload' && upload.hasCreatedTargets) {
    return 'unknown';
  }

  if (
    REJECTED_BEFORE_EXECUTION_CODES.has(code) ||
    LOCAL_FAILURE_CODES.has(code)
  ) {
    return 'not-started';
  }

  return 'unknown';
};

const getRecoveryHint = ({
  phase,
  outcome,
  hasAppliedApplicationChanges,
}: {
  phase: AppApplyPhase;
  outcome: AppApplyOutcome;
  hasAppliedApplicationChanges: boolean;
}) => {
  if (phase === 'applicationUninstalls') {
    return 'The app is applied, but some applications are still installed. Run twenty app apply --prune again to uninstall them.';
  }

  if (outcome === 'applied') {
    return 'The app is applied, but its deferred operations may still be running. Wait for them before applying or uninstalling again.';
  }

  if (outcome === 'not-started') {
    return 'Fix the problem, then run twenty app apply again. It rebuilds the app and requests a fresh plan.';
  }

  if (outcome === 'partial' && hasAppliedApplicationChanges) {
    return 'Some applications were already changed. Fix the problem, then run twenty app apply again to continue from there.';
  }

  return `The ${phase} step may have changed the workspace. Run twenty app plan to see where it stands before applying again.`;
};

export const createApplyFailure = ({
  error,
  phase,
  completedPhases,
  appliedApplicationChanges,
  upload,
  signal,
}: {
  error: unknown;
  phase: AppApplyPhase;
  completedPhases: AppApplyPhase[];
  appliedApplicationChanges: InstalledApplicationChange[];
  upload: AppUploadProgress;
  signal: AbortSignal;
}) => {
  const cliError = toCliError(error, signal);
  const hasAppliedApplicationChanges = isNonEmptyArray(
    appliedApplicationChanges,
  );
  const phaseOutcome = getOutcome({ phase, code: cliError.code, upload });
  const outcome =
    phaseOutcome === 'not-started' && hasAppliedApplicationChanges
      ? 'partial'
      : phaseOutcome;

  return withPhaseDetails({
    error: hasAppliedApplicationChanges
      ? new CliError({
          cause: cliError,
          code: cliError.code,
          exitCode: cliError.exitCode,
          message: cliError.message,
          hint: cliError.hint,
          details: {
            ...cliError.details,
            applicationChanges: appliedApplicationChanges,
          },
        })
      : cliError,
    phase,
    outcome,
    completedPhases,
    hint: getRecoveryHint({ phase, outcome, hasAppliedApplicationChanges }),
  });
};
