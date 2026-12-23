/* @license Enterprise */

import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

export const countApplicationPriceUnits = ({
  price: { per },
  workspaceMemberCount,
  connectedAccountCount,
}: {
  price: Pick<ApplicationBillingPrice, 'per'>;
  workspaceMemberCount: number;
  connectedAccountCount: number;
}): number => {
  if (!isDefined(per)) {
    return 1;
  }

  switch (per) {
    case 'WORKSPACE_MEMBER':
      return workspaceMemberCount;
    case 'CONNECTED_ACCOUNT':
      return connectedAccountCount;
    default:
      return assertUnreachable(per);
  }
};
