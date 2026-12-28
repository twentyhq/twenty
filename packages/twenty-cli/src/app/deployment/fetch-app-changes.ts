import { isDefined } from 'twenty-shared/utils';

import { fetchAppPlan } from '@/app/deployment/fetch-app-plan';
import { fetchInstalledApplicationChanges } from '@/app/deployment/fetch-installed-application-changes';
import { type AppPlanAction } from '@/app/deployment/types/app-plan.type';
import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { CliError } from '@/output/cli-error';
import { type Output } from '@/output/types/output.type';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';

export type AppChanges = {
  applicationChanges: InstalledApplicationChange[];
  actions: AppPlanAction[] | undefined;
  metadataPlanError: CliError | undefined;
};

// Metadata can reference an application that is not installed yet, in which case
// the server only accepts to plan it once that application is there
export const fetchAppChanges = async ({
  build,
  inferDeletionFromMissingEntities,
  target,
  signal,
  output,
}: {
  build: ToolingBuild;
  inferDeletionFromMissingEntities: boolean | undefined;
  target: ResolvedTarget;
  signal: AbortSignal;
  output: Pick<Output, 'warn'>;
}): Promise<AppChanges> => {
  let actions: AppPlanAction[] | undefined;
  let metadataPlanError: CliError | undefined;

  try {
    actions = await fetchAppPlan({
      build,
      inferDeletionFromMissingEntities,
      target,
      signal,
    });
  } catch (error) {
    if (!(error instanceof CliError) || error.code !== 'GRAPHQL_ERROR') {
      throw error;
    }

    metadataPlanError = error;
  }

  const applicationChanges = await fetchInstalledApplicationChanges({
    build,
    inferDeletionFromMissingEntities,
    target,
    signal,
    output,
  });

  if (
    isDefined(metadataPlanError) &&
    !applicationChanges.some(
      ({ type }) => type === 'INSTALL' || type === 'UPGRADE',
    )
  ) {
    throw metadataPlanError;
  }

  return { applicationChanges, actions, metadataPlanError };
};
