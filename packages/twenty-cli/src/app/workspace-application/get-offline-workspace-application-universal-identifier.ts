import { isWorkspaceApplicationProject } from '@/app/workspace-application/is-workspace-application-project';
import { WORKSPACE_APPLICATION_PLACEHOLDER_UNIVERSAL_IDENTIFIER } from '@/app/workspace-application/workspace-application-placeholder-universal-identifier.constant';

export const getOfflineWorkspaceApplicationUniversalIdentifier = async (
  appPath: string,
): Promise<string | undefined> =>
  (await isWorkspaceApplicationProject(appPath))
    ? WORKSPACE_APPLICATION_PLACEHOLDER_UNIVERSAL_IDENTIFIER
    : undefined;
