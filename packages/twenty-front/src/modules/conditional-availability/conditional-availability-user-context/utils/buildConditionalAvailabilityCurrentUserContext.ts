import { type CurrentWorkspaceMember } from '@/auth/states/currentWorkspaceMemberState';
import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';

export const buildConditionalAvailabilityCurrentUserContext = ({
  featureFlags,
  permissionFlags,
  currentWorkspaceMember,
  currentRoleObjectPermissions,
}: {
  featureFlags: Record<string, boolean>;
  permissionFlags: Record<string, boolean>;
  currentWorkspaceMember: Pick<CurrentWorkspaceMember, 'id' | 'roles'> | null;
  currentRoleObjectPermissions: Omit<
    ConditionalAvailabilityCurrentUserContext['currentRole'],
    'universalIdentifier'
  >;
}): ConditionalAvailabilityCurrentUserContext => ({
  featureFlags,
  permissionFlags,
  currentRole: {
    universalIdentifier:
      currentWorkspaceMember?.roles?.at(0)?.universalIdentifier ?? null,
    ...currentRoleObjectPermissions,
  },
  currentWorkspaceMember: { id: currentWorkspaceMember?.id ?? null },
});
