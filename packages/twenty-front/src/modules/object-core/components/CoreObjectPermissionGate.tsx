import { type ReactNode } from 'react';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { type PermissionFlagType } from '~/generated-metadata/graphql';

type CoreObjectPermissionGateProps = {
  permissionFlag: PermissionFlagType;
  deniedMessage: string;
  children: ReactNode;
};

export const CoreObjectPermissionGate = ({
  permissionFlag,
  deniedMessage,
  children,
}: CoreObjectPermissionGateProps) => {
  const hasPermission = useHasPermissionFlag(permissionFlag);

  if (!hasPermission) {
    return (
      <WorkspaceRouteUnavailable>{deniedMessage}</WorkspaceRouteUnavailable>
    );
  }

  return <>{children}</>;
};
