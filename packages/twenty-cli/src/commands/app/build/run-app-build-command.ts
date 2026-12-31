import { isDefined } from 'twenty-shared/utils';

import { formatBuildSummary } from '@/app/format-build-summary';
import { resolveAppProject } from '@/app/project/resolve-app-project';
import { runAppBuild } from '@/app/run-app-operation';
import { getOfflineWorkspaceApplicationUniversalIdentifier } from '@/app/workspace-application/get-offline-workspace-application-universal-identifier';
import { readStringOption } from '@/catalog/read-command-values';
import { type CommandRun } from '@/catalog/types/command-run.type';

export const runAppBuildCommand: CommandRun = async (context) => {
  const appProject = await resolveAppProject({
    explicitPath: readStringOption(context.options, 'path'),
    workingDirectory: process.cwd(),
  });
  const workspaceApplicationUniversalIdentifier =
    await getOfflineWorkspaceApplicationUniversalIdentifier(appProject.path);
  const { project, sdk, data, diagnostics, durationMilliseconds } =
    await runAppBuild({ context, workspaceApplicationUniversalIdentifier });

  if (isDefined(workspaceApplicationUniversalIdentifier)) {
    context.output.warn({
      code: 'WORKSPACE_APPLICATION_PLACEHOLDER',
      message: `This build has no target workspace, so it uses the placeholder application identifier ${workspaceApplicationUniversalIdentifier}. Its output cannot be applied. Run twenty app apply, which builds the project for its target.`,
    });
  }

  return {
    data: {
      app: { path: project.path, name: project.name },
      sdk: { version: sdk.version },
      application: data.application,
      contentHash: data.contentHash,
      files: data.files,
      manifestFormat: data.manifestFormat,
      manifest: data.manifest,
      diagnostics,
      durationMilliseconds,
    },
    human: formatBuildSummary({
      build: data,
      durationMilliseconds,
    }),
  };
};
