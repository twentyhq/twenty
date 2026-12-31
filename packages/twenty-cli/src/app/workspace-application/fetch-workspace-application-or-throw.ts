import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fetchWorkspaceOrThrow } from '@/app/fetch-workspace-or-throw';
import { type WorkspaceApplication } from '@/app/workspace-application/workspace-application.type';
import { CliError } from '@/output/cli-error';
import { EXIT_CODE } from '@/output/constants/exit-code.constant';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';

export const fetchWorkspaceApplicationOrThrow = async ({
  target,
  signal,
}: {
  target: ResolvedTarget;
  signal: AbortSignal;
}): Promise<WorkspaceApplication> => {
  const workspace = await fetchWorkspaceOrThrow({
    target,
    signal,
    shouldIncludeCustomApplication: true,
    shouldIncludeFeatureFlags: true,
  });
  const isEnabled = workspace.featureFlags?.some(
    ({ key, value }) =>
      key === FeatureFlagKey.IS_WORKSPACE_CONFIGURATION_AS_CODE_ENABLED &&
      value === true,
  );

  if (isEnabled !== true) {
    throw new CliError({
      code: 'INVALID_INPUT',
      exitCode: EXIT_CODE.USAGE,
      message: `This project uses defineWorkspaceApplication, which is not enabled for workspace ${workspace.id} on ${target.apiUrl}.`,
      hint: `Ask a server administrator to enable the ${FeatureFlagKey.IS_WORKSPACE_CONFIGURATION_AS_CODE_ENABLED} feature flag for this workspace.`,
    });
  }

  const universalIdentifier =
    workspace.workspaceCustomApplication?.universalIdentifier;

  if (!isDefined(universalIdentifier)) {
    throw new CliError({
      code: 'APP_NOT_FOUND',
      message: `Workspace ${workspace.id} on ${target.apiUrl} has no custom application.`,
    });
  }

  return {
    universalIdentifier: universalIdentifier.toLowerCase(),
    workspace: {
      id: workspace.id,
      displayName: workspace.displayName ?? null,
    },
  };
};
