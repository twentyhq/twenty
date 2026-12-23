/* @license Enterprise */

import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

const countUnits = ({
  per,
  workspaceMemberCount,
  connectedAccountCount,
}: {
  per: NonNullable<ApplicationBillingPrice['per']>;
  workspaceMemberCount: number;
  connectedAccountCount: number;
}): number => {
  switch (per) {
    case 'WORKSPACE_MEMBER':
      return workspaceMemberCount;
    case 'CONNECTED_ACCOUNT':
      return connectedAccountCount;
    default:
      return assertUnreachable(per);
  }
};

export const computeApplicationPriceQuantity = ({
  price: { per, freeQuantity },
  workspaceMemberCount,
  connectedAccountCount,
}: {
  price: Pick<ApplicationBillingPrice, 'per' | 'freeQuantity'>;
  workspaceMemberCount: number;
  connectedAccountCount: number;
}): number =>
  isDefined(per)
    ? Math.max(
        0,
        countUnits({ per, workspaceMemberCount, connectedAccountCount }) -
          (freeQuantity ?? 0),
      )
    : 1;
