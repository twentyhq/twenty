import { type SettingsApplicationInstallRequest } from '@/settings/applications/types/SettingsApplicationInstallRequest';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { type PendingOAuthClientInstallRequestsQuery } from '~/generated-metadata/graphql';

export const addWorkspaceMemberToInstallRequests = ({
  installRequests,
  workspaceMembers,
}: {
  installRequests: PendingOAuthClientInstallRequestsQuery['pendingOAuthClientInstallRequests'];
  workspaceMembers: (PartialWorkspaceMember & { userId?: string })[];
}): SettingsApplicationInstallRequest[] =>
  installRequests.map((installRequest) => ({
    ...installRequest,
    workspaceMember: workspaceMembers.find(
      ({ userId }) => userId === installRequest.userId,
    ),
  }));
