import { isNonEmptyArray } from 'twenty-shared/utils';

import { fetchWorkspaceOrThrow } from '@/app/fetch-workspace-or-throw';
import { isSameUniversalIdentifier } from '@/app/is-same-universal-identifier';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { CliError } from '@/output/cli-error';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';

export const assertNoInstalledApplicationsOrThrow = ({
  build,
}: {
  build: ToolingBuild;
}): void => {
  if (isNonEmptyArray(build.installedApplications)) {
    throw new CliError({
      code: 'INVALID_INPUT',
      message: `${build.application.displayName} lists installed applications with defineInstalledApplication, which only the workspace custom app can do.`,
      hint: 'Delete the defineInstalledApplication files from this project.',
    });
  }
};

// The build alone cannot tell the workspace custom app from another app
export const assertInstalledApplicationsAllowedOnTargetOrThrow = async ({
  build,
  target,
  signal,
}: {
  build: ToolingBuild;
  target: ResolvedTarget;
  signal: AbortSignal;
}): Promise<void> => {
  if (!isNonEmptyArray(build.installedApplications)) {
    return;
  }

  const workspace = await fetchWorkspaceOrThrow({
    target,
    signal,
    shouldIncludeCustomApplication: true,
  });

  if (
    !isSameUniversalIdentifier({
      value: workspace.workspaceCustomApplication?.universalIdentifier,
      universalIdentifier: build.application.universalIdentifier,
    })
  ) {
    assertNoInstalledApplicationsOrThrow({ build });
  }
};
