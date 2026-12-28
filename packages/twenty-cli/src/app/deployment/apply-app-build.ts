import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { applyAppInServerJob } from '@/app/deployment/apply-app-in-server-job';
import { assertAppRolesAllowedOnTargetOrThrow } from '@/app/deployment/assert-app-roles-allowed';
import { assertInstalledApplicationsAllowedOnTargetOrThrow } from '@/app/deployment/assert-installed-applications-allowed';
import { createApplyFailure } from '@/app/deployment/create-apply-failure';
import { fetchAppChanges } from '@/app/deployment/fetch-app-changes';
import {
  formatAppPlanActions,
  formatDeferredMetadataPlan,
} from '@/app/deployment/format-app-plan';
import { formatInstalledApplicationChanges } from '@/app/deployment/format-installed-application-changes';
import { formatUploadSelection } from '@/app/deployment/format-upload-selection';
import { getAppPlanSummary } from '@/app/deployment/get-app-plan-summary';
import { installDevelopmentApp } from '@/app/deployment/install-development-app';
import { isDestructiveAppPlanAction } from '@/app/deployment/is-destructive-app-plan-action';
import { registerApp } from '@/app/deployment/register-app';
import { requireApproval } from '@/app/deployment/require-approval';
import { resolveSnapshotDirectory } from '@/app/deployment/resolve-snapshot-directory';
import { syncAppManifest } from '@/app/deployment/sync-app-manifest';
import { type AppApplyPhase } from '@/app/deployment/types/app-apply-phase.type';
import { type AppPlanAction } from '@/app/deployment/types/app-plan.type';
import { type AppUploadProgress } from '@/app/deployment/types/app-upload-progress.type';
import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { uploadAppFiles } from '@/app/deployment/upload-app-files';
import { waitForAppDeferredOperations } from '@/app/deployment/wait-for-app-deferred-operations';
import { type TargetCommandContext } from '@/catalog/types/target-command-context.type';
import { formatDataValue } from '@/data/format-data-value';
import { CliError } from '@/output/cli-error';
import { type CliErrorCode } from '@/output/types/cli-error-code.type';
import { isInteractionAllowed } from '@/program/is-interaction-allowed';

export type AppApplyResult = {
  completedPhases: AppApplyPhase[];
  isRegistrationCreated: boolean;
  appliedApplicationChanges: InstalledApplicationChange[];
  appliedActions: AppPlanAction[] | undefined;
  acknowledgedUniversalIdentifier: string;
  upload: AppUploadProgress;
};

const isPlanUnavailable = (error: unknown) =>
  error instanceof CliError && error.code === 'PLAN_UNAVAILABLE';

export const applyAppBuild = async ({
  build,
  appPath,
  context: { target, signal, output, outputMode, options },
  inferDeletionFromMissingEntities,
  isCreationApproved,
  isDeletionApproved,
  approvalSignal,
  beforeWrite,
  flushProgress,
  shouldApplyInServerJob = false,
}: {
  build: ToolingBuild;
  appPath: string;
  context: TargetCommandContext;
  inferDeletionFromMissingEntities: boolean | undefined;
  isCreationApproved: boolean;
  isDeletionApproved: boolean;
  approvalSignal?: AbortSignal;
  beforeWrite?: () => void;
  flushProgress?: () => Promise<void>;
  shouldApplyInServerJob?: boolean;
}): Promise<AppApplyResult> => {
  const completedPhases: AppApplyPhase[] = ['build'];
  const appliedApplicationChanges: InstalledApplicationChange[] = [];
  const upload: AppUploadProgress = {
    fileCount: 0,
    byteCount: 0,
    unchangedFileCount: 0,
    hasCreatedTargets: false,
  };
  const canPrompt = isInteractionAllowed({ options, outputMode });
  const application = build.application;

  const fail = (error: unknown, phase: AppApplyPhase) =>
    createApplyFailure({
      error,
      phase,
      completedPhases,
      appliedApplicationChanges,
      upload,
      signal,
    });

  const completePhase = (phase: AppApplyPhase) => {
    if (!completedPhases.includes(phase)) {
      completedPhases.push(phase);
    }
  };

  const runPhase = async <TResult>(
    phase: AppApplyPhase,
    run: () => Promise<TResult>,
  ) => {
    await flushProgress?.().catch((error: unknown) => {
      throw fail(error, 'confirmation');
    });

    if (['registration', 'installation', 'upload', 'sync'].includes(phase)) {
      try {
        beforeWrite?.();
      } catch (error) {
        throw fail(error, 'confirmation');
      }
    }

    try {
      const result = await run();

      completePhase(phase);

      return result;
    } catch (error) {
      throw fail(error, phase);
    }
  };

  const approve = async (approval: {
    isApproved: boolean;
    question: string;
    code: CliErrorCode;
    message: string;
    hint: string;
  }) => {
    await flushProgress?.().catch((error: unknown) => {
      throw fail(error, 'confirmation');
    });
    return requireApproval({
      ...approval,
      canPrompt,
      declinedMessage: 'Apply stopped at the confirmation prompt.',
      signal: approvalSignal ?? signal,
    })
      .then(() => approvalSignal?.throwIfAborted())
      .catch((error: unknown) => {
        throw fail(error, 'confirmation');
      });
  };

  const previewChanges = () =>
    fetchAppChanges({
      build,
      inferDeletionFromMissingEntities,
      target,
      signal,
      output,
    });

  const previewOrBootstrap = async () => {
    try {
      const changes = await previewChanges();

      completedPhases.push('preview');

      return { ...changes, isRegistrationCreated: false };
    } catch (error) {
      if (!isPlanUnavailable(error)) {
        throw fail(error, 'preview');
      }
    }

    await approve({
      isApproved: isCreationApproved,
      question: `${application.displayName} is not registered. Register it and install it on ${target.apiUrl}?`,
      code: 'CREATE_REQUIRED',
      message: `${application.displayName} has no registration yet. Applying it would create one.`,
      hint: 'Run twenty app apply --create to register it and install it in this workspace.',
    });

    output.progress({ message: 'Registering the app…' });
    await runPhase('registration', () =>
      registerApp({ application, target, signal }),
    );
    output.progress({ message: 'Installing the development app…' });
    await runPhase('installation', () =>
      installDevelopmentApp({ application, target, signal }),
    );
    output.progress({ message: 'Computing metadata plan…' });

    return {
      ...(await runPhase('preview', previewChanges)),
      isRegistrationCreated: true,
    };
  };

  const approveDeletions = async ({
    destructiveCount,
    uninstallCount,
  }: {
    destructiveCount: number;
    uninstallCount: number;
  }) => {
    if (destructiveCount === 0 && uninstallCount === 0) {
      return;
    }

    const deletionLabel = [
      ...(destructiveCount > 0
        ? [
            `${destructiveCount} ${
              destructiveCount === 1
                ? 'object or field deletion that permanently deletes'
                : 'object or field deletions that permanently delete'
            } stored data`,
          ]
        : []),
      ...(uninstallCount > 0
        ? [
            `${uninstallCount} ${
              uninstallCount === 1
                ? 'application uninstall that permanently deletes its data'
                : 'application uninstalls that permanently delete their data'
            }`,
          ]
        : []),
    ].join(' and ');

    await approve({
      isApproved: isDeletionApproved,
      question: `Apply ${deletionLabel} on ${target.apiUrl}?`,
      code: 'CONFIRMATION_REQUIRED',
      message: `The plan includes ${deletionLabel}.`,
      hint: 'Review it with twenty app plan, then pass --yes to apply it, or --no-prune to keep entities missing from source.',
    });
  };

  const snapshotDirectory = resolveSnapshotDirectory({
    build,
    appPath,
  });

  output.progress({ message: `Computing metadata plan on ${target.apiUrl}…` });

  await assertAppRolesAllowedOnTargetOrThrow({ build, target, signal })
    .then(() =>
      assertInstalledApplicationsAllowedOnTargetOrThrow({
        build,
        target,
        signal,
      }),
    )
    .catch((error: unknown) => {
      throw fail(error, 'preview');
    });

  const approvedDeletionUniversalIdentifiers = new Set<string>();

  const reviewChanges = async ({
    applicationChanges,
    actions,
    metadataPlanError,
  }: {
    applicationChanges: InstalledApplicationChange[];
    actions: AppPlanAction[] | undefined;
    metadataPlanError?: CliError;
  }) => {
    const summary = getAppPlanSummary(actions ?? []);
    const uninstalls = applicationChanges.filter(
      ({ type }) => type === 'UNINSTALL',
    );

    if (outputMode === 'human') {
      const stream = process.stderr;
      const messages = [
        ...(isNonEmptyArray(applicationChanges)
          ? [formatInstalledApplicationChanges({ applicationChanges, stream })]
          : []),
        ...(isDefined(actions)
          ? [
              formatAppPlanActions({
                actions,
                summary,
                inferDeletionFromMissingEntities,
                stream,
              }),
            ]
          : []),
        ...(isDefined(metadataPlanError)
          ? [formatDeferredMetadataPlan(metadataPlanError.message)]
          : []),
      ];

      for (const message of messages) {
        output.progress({ message });
      }
    }

    await approveDeletions({
      destructiveCount: summary.destructive,
      uninstallCount: uninstalls.length,
    });

    for (const { universalIdentifier } of [
      ...uninstalls,
      ...(actions ?? []).filter(isDestructiveAppPlanAction),
    ]) {
      if (isDefined(universalIdentifier)) {
        approvedDeletionUniversalIdentifiers.add(universalIdentifier);
      }
    }
  };

  const {
    applicationChanges,
    actions,
    metadataPlanError,
    isRegistrationCreated,
  } = await previewOrBootstrap();

  if (!shouldApplyInServerJob && !isDefined(actions)) {
    throw fail(metadataPlanError, 'preview');
  }

  if (!shouldApplyInServerJob && isNonEmptyArray(applicationChanges)) {
    output.warn({
      code: 'APPLICATION_CHANGES_NOT_APPLIED',
      message: `Some applications do not match defineInstalledApplication: ${applicationChanges
        .map(({ name }) => formatDataValue(name))
        .join(', ')}. Run twenty app apply to update them.`,
    });
  }

  await reviewChanges({
    applicationChanges: shouldApplyInServerJob ? applicationChanges : [],
    actions,
    metadataPlanError,
  });

  if (!isRegistrationCreated) {
    await runPhase('installation', () =>
      installDevelopmentApp({ application, target, signal }),
    );
  }

  output.progress({ message: 'Checking the files already uploaded…' });
  await runPhase('upload', () =>
    uploadAppFiles({
      build,
      snapshotDirectory,
      target,
      signal,
      progress: upload,
      onFilesSelected: async (selection) => {
        output.progress({ message: formatUploadSelection(selection) });
        await flushProgress?.();
      },
    }),
  );

  const applyInServerJob = async () => {
    while (true) {
      const result = await applyAppInServerJob({
        build,
        inferDeletionFromMissingEntities,
        approvedDeletionUniversalIdentifiers: [
          ...approvedDeletionUniversalIdentifiers,
        ],
        appliedApplicationChanges,
        completePhase,
        fail,
        target,
        signal,
        output,
      });

      if (
        !isDefined(result) ||
        (!isNonEmptyArray(result.unapprovedActions) &&
          !isNonEmptyArray(result.unapprovedUninstalls))
      ) {
        return result;
      }

      await reviewChanges({
        applicationChanges: result.unapprovedUninstalls,
        actions: isNonEmptyArray(result.unapprovedActions)
          ? result.unapprovedActions
          : undefined,
      });
    }
  };

  output.progress({ message: 'Synchronizing the app…' });

  const jobResult = shouldApplyInServerJob
    ? await applyInServerJob()
    : undefined;
  const { actions: appliedActions, acknowledgedUniversalIdentifier } =
    isDefined(jobResult)
      ? {
          actions: jobResult.appliedActions,
          acknowledgedUniversalIdentifier: application.universalIdentifier,
        }
      : await runPhase('sync', () =>
          syncAppManifest({
            build,
            inferDeletionFromMissingEntities,
            target,
            signal,
          }),
        );

  if (shouldApplyInServerJob) {
    output.progress({
      message: 'Waiting for the deferred operations to finish…',
    });

    await runPhase('deferredOperations', () =>
      waitForAppDeferredOperations({
        universalIdentifier: acknowledgedUniversalIdentifier,
        target,
        signal,
      }),
    );
  }

  return {
    completedPhases,
    isRegistrationCreated,
    appliedApplicationChanges,
    appliedActions,
    acknowledgedUniversalIdentifier,
    upload,
  };
};
