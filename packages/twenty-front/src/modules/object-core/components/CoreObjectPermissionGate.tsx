import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const DENIED_MESSAGE_BY_PERMISSION_FLAG = {
  [PermissionFlagType.AGENT_READ]: msg`You do not have permission to access agents.`,
  [PermissionFlagType.LOGIC_FUNCTION_READ]: msg`You do not have permission to access functions.`,
  [PermissionFlagType.WEBHOOK_READ]: msg`You do not have permission to access webhooks.`,
  [PermissionFlagType.WORKFLOW_READ]: msg`You do not have permission to access workflows.`,
} satisfies Partial<Record<PermissionFlagType, MessageDescriptor>>;

type CoreObjectPermissionGateProps = {
  permissionFlag: keyof typeof DENIED_MESSAGE_BY_PERMISSION_FLAG;
  children: ReactNode;
};

export const CoreObjectPermissionGate = ({
  permissionFlag,
  children,
}: CoreObjectPermissionGateProps) => {
  const { t } = useLingui();
  const hasPermission = useHasPermissionFlag(permissionFlag);

  if (!hasPermission) {
    return (
      <WorkspaceRouteUnavailable>
        {t(DENIED_MESSAGE_BY_PERMISSION_FLAG[permissionFlag])}
      </WorkspaceRouteUnavailable>
    );
  }

  return <>{children}</>;
};
