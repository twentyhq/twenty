import { isDefined } from 'twenty-shared/utils';

import { assertAppRolesAllowedOnTargetOrThrow } from '@/app/deployment/assert-app-roles-allowed';
import { assertInstalledApplicationsAllowedOnTargetOrThrow } from '@/app/deployment/assert-installed-applications-allowed';
import { fetchAppChanges } from '@/app/deployment/fetch-app-changes';
import { formatAppPlan } from '@/app/deployment/format-app-plan';
import { getAppPlanSummary } from '@/app/deployment/get-app-plan-summary';
import { readInferDeletionOption } from '@/app/deployment/read-infer-deletion-option';
import { runAppBuild } from '@/app/run-app-operation';
import { type CommandRun } from '@/catalog/types/command-run.type';
import { type TargetCommandContext } from '@/catalog/types/target-command-context.type';

export const runAppPlanCommand: CommandRun<TargetCommandContext> = async (
  context,
) => {
  const startedAt = performance.now();
  const inferDeletionFromMissingEntities = readInferDeletionOption(context);
  const {
    project,
    sdk,
    data: build,
    diagnostics,
  } = await runAppBuild({ context });

  context.output.progress({
    message: 'Computing metadata plan (read-only, nothing will be applied)…',
  });

  await assertAppRolesAllowedOnTargetOrThrow({
    build,
    target: context.target,
    signal: context.signal,
  });
  await assertInstalledApplicationsAllowedOnTargetOrThrow({
    build,
    target: context.target,
    signal: context.signal,
  });

  const { applicationChanges, actions, metadataPlanError } =
    await fetchAppChanges({
      build,
      inferDeletionFromMissingEntities,
      target: context.target,
      signal: context.signal,
      output: context.output,
    });
  const summary = isDefined(actions) ? getAppPlanSummary(actions) : undefined;

  return {
    data: {
      app: { path: project.path, name: project.name },
      sdk: { version: sdk.version },
      application: build.application,
      contentHash: build.contentHash,
      plan: true,
      inferDeletionFromMissingEntities:
        inferDeletionFromMissingEntities ?? null,
      applicationChanges,
      actions: actions ?? null,
      summary: summary ?? null,
      metadataPlanError: isDefined(metadataPlanError)
        ? { code: metadataPlanError.code, message: metadataPlanError.message }
        : null,
      diagnostics,
      durationMilliseconds: Math.round(performance.now() - startedAt),
    },
    human: formatAppPlan({
      applicationName: build.application.displayName,
      apiUrl: context.target.apiUrl,
      applicationChanges,
      actions,
      summary,
      metadataPlanErrorMessage: metadataPlanError?.message,
      inferDeletionFromMissingEntities,
    }),
  };
};
