import { t } from '@lingui/core/macro';

import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

export const getApplicationBillingPriceUnitOptions = (): {
  label: string;
  value: ApplicationBillingPriceUnit | null;
}[] => [
  { label: t`Workspace`, value: null },
  { label: t`Member`, value: ApplicationBillingPriceUnit.WORKSPACE_MEMBER },
  {
    label: t`Connected account`,
    value: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
  },
];
