import { isDefined } from 'twenty-shared/utils';

import { assertAppRolesAllowedOnTargetOrThrow } from '@/app/deployment/assert-app-roles-allowed';
import { fetchAppPlan } from '@/app/deployment/fetch-app-plan';
import { formatAppPlan } from '@/app/deployment/format-app-plan';
import { getAppPlanSummary } from '@/app/deployment/get-app-plan-summary';
import { readInferDeletionOption } from '@/app/deployment/read-infer-deletion-option';
import { resolveAppProject } from '@/app/project/resolve-app-project';
import { runAppBuild } from '@/app/run-app-operation';
import { resolveWorkspaceApplication } from '@/app/workspace-application/resolve-workspace-application';
import { readStringOption } from '@/catalog/read-command-values';
import { type CommandRun } from '@/catalog/types/command-run.type';
import { type TargetCommandContext } from '@/catalog/types/target-command-context.type';

export const runAppPlanCommand: CommandRun<TargetCommandContext> = async (
  context,
) => {
  const startedAt = performance.now();
  const inferDeletionFromMissingEntities = readInferDeletionOption(context);
  const appProject = await resolveAppProject({
    explicitPath: readStringOption(context.options, 'path'),
    workingDirectory: process.cwd(),
  });
  const workspaceApplication = await resolveWorkspaceApplication({
    appPath: appProject.path,
    target: context.target,
    signal: context.signal,
  });
  const {
    project,
    sdk,
    data: build,
    diagnostics,
  } = await runAppBuild({
    context,
    workspaceApplicationUniversalIdentifier:
      workspaceApplication?.universalIdentifier,
  });

  context.output.progress({
    message: 'Computing metadata plan (read-only, nothing will be applied)…',
  });

  await assertAppRolesAllowedOnTargetOrThrow({
    build,
    target: context.target,
    signal: context.signal,
  });

  const actions = await fetchAppPlan({
    build,
    inferDeletionFromMissingEntities,
    target: context.target,
    signal: context.signal,
  });
  const summary = getAppPlanSummary(actions);

  return {
    data: {
      app: { path: project.path, name: project.name },
      sdk: { version: sdk.version },
      application: build.application,
      ...(isDefined(workspaceApplication)
        ? { workspace: workspaceApplication.workspace }
        : {}),
      contentHash: build.contentHash,
      plan: true,
      inferDeletionFromMissingEntities:
        inferDeletionFromMissingEntities ?? null,
      actions,
      summary,
      diagnostics,
      durationMilliseconds: Math.round(performance.now() - startedAt),
    },
    human: formatAppPlan({
      applicationName: build.application.displayName,
      apiUrl: context.target.apiUrl,
      workspace: workspaceApplication?.workspace,
      actions,
      summary,
      inferDeletionFromMissingEntities,
    }),
  };
};
