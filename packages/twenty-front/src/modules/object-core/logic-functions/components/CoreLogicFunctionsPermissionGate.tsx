import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { PermissionFlagType } from 'twenty-shared/constants';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

type CoreLogicFunctionsPermissionGateProps = {
  children: ReactNode;
};

export const CoreLogicFunctionsPermissionGate = ({
  children,
}: CoreLogicFunctionsPermissionGateProps) => {
  const { t } = useLingui();
  const canManageLogicFunctions = useHasPermissionFlag(
    PermissionFlagType.WORKFLOWS,
  );

  if (!canManageLogicFunctions) {
    return (
      <WorkspaceRouteUnavailable>{t`You do not have permission to access functions.`}</WorkspaceRouteUnavailable>
    );
  }

  return <>{children}</>;
};
