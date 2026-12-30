import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { addWorkspaceMemberToInstallRequests } from '@/settings/applications/utils/addWorkspaceMemberToInstallRequests';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useQuery } from '@apollo/client/react';
import { PendingOAuthClientInstallRequestsDocument } from '~/generated-metadata/graphql';

export const usePendingApplicationInstallRequests = () => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const { data, error } = useQuery(PendingOAuthClientInstallRequestsDocument, {
    skip: currentWorkspace?.isOAuthClientInstallRestricted !== true,
    fetchPolicy: 'cache-and-network',
  });

  const installRequests = addWorkspaceMemberToInstallRequests({
    installRequests: data?.pendingOAuthClientInstallRequests ?? [],
    workspaceMembers: currentWorkspaceMembers,
  });

  return { installRequests, error };
};
