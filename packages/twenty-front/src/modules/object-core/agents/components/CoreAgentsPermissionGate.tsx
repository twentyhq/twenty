import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';

type CoreAgentsPermissionGateProps = {
  children: ReactNode;
};

export const CoreAgentsPermissionGate = ({
  children,
}: CoreAgentsPermissionGateProps) => {
  const { t } = useLingui();

  return (
    <CoreObjectPermissionGate
      permissionFlag={PermissionFlagType.AGENT_READ}
      deniedMessage={t`You do not have permission to access agents.`}
    >
      {children}
    </CoreObjectPermissionGate>
  );
};
