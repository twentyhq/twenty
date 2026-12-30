import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

type CoreLogicFunctionsPermissionGateProps = {
  children: ReactNode;
};

export const CoreLogicFunctionsPermissionGate = ({
  children,
}: CoreLogicFunctionsPermissionGateProps) => {
  const { t } = useLingui();
  const isFunctionsPageEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_FUNCTIONS_PAGE_ENABLED,
  );

  if (!isFunctionsPageEnabled) {
    return (
      <WorkspaceRouteUnavailable>{t`Functions are not enabled for this workspace.`}</WorkspaceRouteUnavailable>
    );
  }

  return (
    <CoreObjectPermissionGate
      permissionFlag={PermissionFlagType.LOGIC_FUNCTION_READ}
      deniedMessage={t`You do not have permission to access functions.`}
    >
      {children}
    </CoreObjectPermissionGate>
  );
};
