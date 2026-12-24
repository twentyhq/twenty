/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { findIncreasedApplicationPriceIds } from 'src/engine/core-modules/billing/utils/find-increased-application-price-ids.util';

const findIncreasedIds = ({
  currentQuantity,
  updatedQuantity,
}: {
  currentQuantity?: number;
  updatedQuantity?: number;
}) => {
  const buildItems = (quantity?: number) =>
    isDefined(quantity) ? [{ stripeProductId: 'product', quantity }] : [];

  return findIncreasedApplicationPriceIds({
    targetApplicationProducts: [
      {
        applicationPriceUniversalIdentifier: 'price',
        billingProduct: { stripeProductId: 'product' },
      },
    ],
    currentApplicationItems: buildItems(currentQuantity),
    updatedApplicationItems: buildItems(updatedQuantity),
  });
};

describe('findIncreasedApplicationPriceIds', () => {
  it.each([
    ['a first billed unit', { updatedQuantity: 1 }, ['price']],
    ['one more unit', { currentQuantity: 1, updatedQuantity: 2 }, ['price']],
    ['an unchanged quantity', { currentQuantity: 2, updatedQuantity: 2 }, []],
    ['a lower quantity', { currentQuantity: 2, updatedQuantity: 1 }, []],
    ['a price covered by the plan', {}, []],
  ])('handles %s', (_label, quantities, expectedPriceIds) => {
    expect(findIncreasedIds(quantities)).toEqual(expectedPriceIds);
  });
});
