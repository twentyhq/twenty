import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import {
  ApplicationRegistrationException,
  ApplicationRegistrationExceptionCode,
} from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { MAX_APPLICATION_REGISTRATION_BILLING_PRICES } from 'src/engine/core-modules/application/application-registration/constants/max-application-registration-billing-prices.constant';
import { type ApplicationRegistrationBillingPriceChange } from 'src/engine/core-modules/application/application-registration/types/application-registration-billing-price-change.type';
import { assertApplicationBillingPricePlanOverridesOrThrow } from 'src/engine/core-modules/application/application-registration/utils/assert-application-billing-price-plan-overrides-or-throw.util';
import { buildApplicationBillingPrice } from 'src/engine/core-modules/application/application-registration/utils/build-application-billing-price.util';
import { areApplicationBillingPricesValid } from 'src/engine/core-modules/application/utils/are-application-billing-prices-valid.util';

const applyChangeOrThrow = ({
  existingBillingPrices,
  change,
}: {
  existingBillingPrices: ApplicationBillingPrice[];
  change: ApplicationRegistrationBillingPriceChange;
}): ApplicationBillingPrice[] => {
  if (change.type === 'create') {
    return [
      ...existingBillingPrices,
      buildApplicationBillingPrice({ billingPriceInput: change.billingPrice }),
    ];
  }

  const changedBillingPrice = existingBillingPrices.find(
    ({ universalIdentifier }) =>
      universalIdentifier === change.universalIdentifier,
  );

  if (!isDefined(changedBillingPrice)) {
    throw new ApplicationRegistrationException(
      `Billing price ${change.universalIdentifier} does not exist on this registration`,
      ApplicationRegistrationExceptionCode.INVALID_INPUT,
    );
  }

  if (change.type === 'delete') {
    return existingBillingPrices.filter(
      (billingPrice) => billingPrice !== changedBillingPrice,
    );
  }

  return existingBillingPrices.map((billingPrice) =>
    billingPrice === changedBillingPrice
      ? buildApplicationBillingPrice({
          existingBillingPrice: changedBillingPrice,
          billingPriceInput: change.billingPrice,
        })
      : billingPrice,
  );
};

export const applyApplicationRegistrationBillingPriceChangeOrThrow = ({
  existingBillingPrices,
  change,
  sellablePlanKeys,
}: {
  existingBillingPrices: ApplicationBillingPrice[];
  change: ApplicationRegistrationBillingPriceChange;
  sellablePlanKeys: string[];
}): ApplicationBillingPrice[] => {
  if (
    change.type !== 'delete' &&
    isNonEmptyArray(change.billingPrice.planOverrides)
  ) {
    assertApplicationBillingPricePlanOverridesOrThrow({
      planOverrides: change.billingPrice.planOverrides,
      sellablePlanKeys,
    });
  }

  const billingPrices = applyChangeOrThrow({ existingBillingPrices, change });

  // Only a creation is capped: a registration seeded above the maximum must still be able to delete
  if (
    change.type === 'create' &&
    billingPrices.length > MAX_APPLICATION_REGISTRATION_BILLING_PRICES
  ) {
    throw new ApplicationRegistrationException(
      `A registration holds at most ${MAX_APPLICATION_REGISTRATION_BILLING_PRICES} billing prices`,
      ApplicationRegistrationExceptionCode.INVALID_INPUT,
    );
  }

  if (!areApplicationBillingPricesValid(billingPrices)) {
    throw new ApplicationRegistrationException(
      'Invalid billing prices',
      ApplicationRegistrationExceptionCode.INVALID_INPUT,
    );
  }

  return billingPrices;
};
