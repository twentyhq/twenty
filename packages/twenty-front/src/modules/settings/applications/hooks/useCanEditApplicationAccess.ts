import { FeatureFlagKey } from 'twenty-shared/types';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCanEditApplicationAccess = (): boolean => {
  const canManageApplications = useHasPermissionFlag(
    PermissionFlagType.APPLICATIONS,
  );
  const canManageRoles = useHasPermissionFlag(PermissionFlagType.ROLES);
  const isApplicationGrantEditEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
  );

  return (
    isApplicationGrantEditEnabled && canManageApplications && canManageRoles
  );
};
