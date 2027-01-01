import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { type PendingOAuthClientInstallRequestsQuery } from '~/generated-metadata/graphql';

export type SettingsApplicationInstallRequest =
  PendingOAuthClientInstallRequestsQuery['pendingOAuthClientInstallRequests'][number] & {
    workspaceMember?: PartialWorkspaceMember;
  };
