import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';

type CoreLogicFunctionsPermissionGateProps = {
  children: ReactNode;
};

export const CoreLogicFunctionsPermissionGate = ({
  children,
}: CoreLogicFunctionsPermissionGateProps) => {
  const { t } = useLingui();

  return (
    <CoreObjectPermissionGate
      permissionFlag={PermissionFlagType.LOGIC_FUNCTION_READ}
      deniedMessage={t`You do not have permission to access functions.`}
    >
      {children}
    </CoreObjectPermissionGate>
  );
};
