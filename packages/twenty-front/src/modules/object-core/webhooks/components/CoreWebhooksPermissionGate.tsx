import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';

type CoreWebhooksPermissionGateProps = {
  children: ReactNode;
};

export const CoreWebhooksPermissionGate = ({
  children,
}: CoreWebhooksPermissionGateProps) => {
  const { t } = useLingui();

  return (
    <CoreObjectPermissionGate
      permissionFlag={PermissionFlagType.API_KEYS_AND_WEBHOOKS}
      deniedMessage={t`You do not have permission to access webhooks.`}
    >
      {children}
    </CoreObjectPermissionGate>
  );
};
