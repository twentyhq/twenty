import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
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
  const canReadLogicFunctions = useHasPermissionFlag(
    PermissionFlagType.LOGIC_FUNCTION_READ,
  );

  if (!isFunctionsPageEnabled) {
    return (
      <WorkspaceRouteUnavailable>{t`Functions are not enabled for this workspace.`}</WorkspaceRouteUnavailable>
    );
  }

  if (!canReadLogicFunctions) {
    return (
      <WorkspaceRouteUnavailable>{t`You do not have permission to access functions.`}</WorkspaceRouteUnavailable>
    );
  }

  return <>{children}</>;
};
