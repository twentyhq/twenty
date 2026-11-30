import { doNotTranslate } from '../shared/utils/doNotTranslate';
import { type CurrentWorkspace } from '../types/CurrentWorkspace';
import { type Session } from '../types/Session';
import { requestGraphql } from './requestGraphql';

type CurrentWorkspaceQueryData = {
  currentWorkspace: {
    displayName: string | null;
    subdomain: string;
    workspaceUrls: { subdomainUrl: string; customUrl: string | null };
  };
};

const CURRENT_WORKSPACE_QUERY = doNotTranslate(
  'query OutlookAddinCurrentWorkspace { currentWorkspace { displayName subdomain workspaceUrls { subdomainUrl customUrl } } }',
);

export const fetchCurrentWorkspace = async (
  session: Session,
): Promise<CurrentWorkspace> => {
  const { currentWorkspace } = await requestGraphql<CurrentWorkspaceQueryData>({
    session,
    endpoint: 'metadata',
    query: CURRENT_WORKSPACE_QUERY,
  });

  return {
    name: currentWorkspace.displayName ?? currentWorkspace.subdomain,
    frontendUrl:
      currentWorkspace.workspaceUrls.customUrl ??
      currentWorkspace.workspaceUrls.subdomainUrl,
  };
};
