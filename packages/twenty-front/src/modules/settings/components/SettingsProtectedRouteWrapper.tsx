import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { useIsLogged } from '@/auth/hooks/useIsLogged';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { Trans } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import {
  type FeatureFlagKey,
  type PermissionFlagType,
} from '~/generated-metadata/graphql';

type SettingsProtectedRouteWrapperProps = {
  children?: ReactNode;
  settingsPermission: PermissionFlagType | PermissionFlagType[];
  requiredFeatureFlag?: FeatureFlagKey;
};

export const SettingsProtectedRouteWrapper = ({
  children,
  settingsPermission,
  requiredFeatureFlag,
}: SettingsProtectedRouteWrapperProps) => {
  const isLogged = useIsLogged();
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const hasPermission = [settingsPermission]
    .flat()
    .some((permissionFlag) => permissionFlagMap[permissionFlag]);
  const requiredFeatureFlagEnabled = useIsFeatureEnabled(
    requiredFeatureFlag || null,
  );
  const workspaceSurface = useWorkspaceSurface();

  if (!isLogged) {
    return null;
  }

  // TODO: move into PageChangeEffect to avoid conflicting and repeated redirects
  if ((requiredFeatureFlag && !requiredFeatureFlagEnabled) || !hasPermission) {
    if (workspaceSurface.type === 'side-panel') {
      return (
        <WorkspaceRouteUnavailable>
          <Trans>You don't have access to this settings page.</Trans>
        </WorkspaceRouteUnavailable>
      );
    }

    return <Navigate to={getSettingsPath(SettingsPath.ProfilePage)} replace />;
  }

  return children ?? <Outlet />;
};
