import { t } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

export const getApplicationBillingPriceFreeQuantityLabel = (
  per: ApplicationBillingPriceUnit,
): string => {
  switch (per) {
    case ApplicationBillingPriceUnit.WORKSPACE_MEMBER:
      return t`Free members`;
    case ApplicationBillingPriceUnit.CONNECTED_ACCOUNT:
      return t`Free connected accounts`;
    default:
      return assertUnreachable(per);
  }
};
