import { fetchWorkspaceApplicationOrThrow } from '@/app/workspace-application/fetch-workspace-application-or-throw';
import { isWorkspaceApplicationProject } from '@/app/workspace-application/is-workspace-application-project';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';

export const resolveWorkspaceApplication = async ({
  appPath,
  target,
  signal,
}: {
  appPath: string;
  target: ResolvedTarget;
  signal: AbortSignal;
}) =>
  (await isWorkspaceApplicationProject(appPath))
    ? fetchWorkspaceApplicationOrThrow({ target, signal })
    : undefined;
