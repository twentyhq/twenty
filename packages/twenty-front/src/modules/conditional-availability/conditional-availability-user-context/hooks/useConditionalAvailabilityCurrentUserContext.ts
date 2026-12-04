import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { targetObjectPermissionsSelector } from '@/object-metadata/states/targetObjectPermissionsSelector';
import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';
import { buildConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/utils/buildConditionalAvailabilityCurrentUserContext';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useWorkspaceFeatureFlagsMap } from '@/workspace/hooks/useWorkspaceFeatureFlagsMap';
import { useMemo } from 'react';

export const useConditionalAvailabilityCurrentUserContext =
  (): ConditionalAvailabilityCurrentUserContext => {
    const featureFlags = useWorkspaceFeatureFlagsMap();
    const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
    const currentWorkspaceMember = useAtomStateValue(
      currentWorkspaceMemberState,
    );
    const { targetObjectReadPermissions, targetObjectWritePermissions } =
      useAtomStateValue(targetObjectPermissionsSelector);

    return useMemo(
      () =>
        buildConditionalAvailabilityCurrentUserContext({
          featureFlags,
          permissionFlags: permissionFlagMap,
          currentWorkspaceMember,
          targetObjectReadPermissions,
          targetObjectWritePermissions,
        }),
      [
        featureFlags,
        permissionFlagMap,
        currentWorkspaceMember,
        targetObjectReadPermissions,
        targetObjectWritePermissions,
      ],
    );
  };
