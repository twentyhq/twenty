import { type ReactNode } from 'react';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { useLingui } from '@lingui/react/macro';
import { PermissionFlagType } from '~/generated-metadata/graphql';

type CoreWorkflowsPermissionGateProps = {
  children: ReactNode;
};

export const CoreWorkflowsPermissionGate = ({
  children,
}: CoreWorkflowsPermissionGateProps) => {
  const { t } = useLingui();
  const canReadWorkflows = useHasPermissionFlag(
    PermissionFlagType.WORKFLOW_READ,
  );

  if (!canReadWorkflows) {
    return (
      <WorkspaceRouteUnavailable>{t`You do not have permission to access workflows.`}</WorkspaceRouteUnavailable>
    );
  }

  return <>{children}</>;
};
