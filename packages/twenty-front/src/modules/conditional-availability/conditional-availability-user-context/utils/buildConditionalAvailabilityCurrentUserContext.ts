import { type CurrentWorkspaceMember } from '@/auth/states/currentWorkspaceMemberState';
import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';

export const buildConditionalAvailabilityCurrentUserContext = ({
  featureFlags,
  permissionFlags,
  currentWorkspaceMember,
  targetObjectReadPermissions,
  targetObjectWritePermissions,
}: {
  featureFlags: Record<string, boolean>;
  permissionFlags: Record<string, boolean>;
  currentWorkspaceMember: Pick<CurrentWorkspaceMember, 'id' | 'roles'> | null;
  targetObjectReadPermissions: Record<string, boolean>;
  targetObjectWritePermissions: Record<string, boolean>;
}): ConditionalAvailabilityCurrentUserContext => ({
  featureFlags,
  permissionFlags,
  currentRole: {
    universalIdentifier:
      currentWorkspaceMember?.roles?.at(0)?.universalIdentifier ?? null,
  },
  currentWorkspaceMember: { id: currentWorkspaceMember?.id ?? null },
  targetObjectReadPermissions,
  targetObjectWritePermissions,
});
