import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';

type CoreWorkflowsPermissionGateProps = {
  children: ReactNode;
};

export const CoreWorkflowsPermissionGate = ({
  children,
}: CoreWorkflowsPermissionGateProps) => {
  const { t } = useLingui();

  return (
    <CoreObjectPermissionGate
      permissionFlag={PermissionFlagType.WORKFLOW_READ}
      deniedMessage={t`You do not have permission to access workflows.`}
    >
      {children}
    </CoreObjectPermissionGate>
  );
};
