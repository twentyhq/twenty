import { omitDeclaredApplicationPricesInTrial } from 'src/engine/core-modules/billing/application-trials/utils/omit-declared-application-prices-in-trial.util';
import { type DeclaredApplicationPrice } from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';

const buildDeclaredPrice = ({
  applicationUniversalIdentifier,
  priceUniversalIdentifier,
}: {
  applicationUniversalIdentifier: string;
  priceUniversalIdentifier: string;
}): DeclaredApplicationPrice => ({
  applicationId: `id-${applicationUniversalIdentifier}`,
  applicationUniversalIdentifier,
  applicationName: 'Application',
  price: {
    universalIdentifier: priceUniversalIdentifier,
    label: 'Platform fee',
    type: 'RECURRING',
    billingPeriod: 'MONTHLY',
    amountCents: 1000,
    trialPeriodDays: 14,
  },
});

describe('omitDeclaredApplicationPricesInTrial', () => {
  it('should leave out only the price of the application whose trial runs', () => {
    const priceInTrial = buildDeclaredPrice({
      applicationUniversalIdentifier: 'application-1',
      priceUniversalIdentifier: 'price-1',
    });
    const otherPriceOfSameApplication = buildDeclaredPrice({
      applicationUniversalIdentifier: 'application-1',
      priceUniversalIdentifier: 'price-2',
    });
    const samePriceOfOtherApplication = buildDeclaredPrice({
      applicationUniversalIdentifier: 'application-2',
      priceUniversalIdentifier: 'price-1',
    });

    expect(
      omitDeclaredApplicationPricesInTrial({
        declaredPrices: [
          priceInTrial,
          otherPriceOfSameApplication,
          samePriceOfOtherApplication,
        ],
        runningTrials: [
          {
            applicationUniversalIdentifier: 'application-1',
            applicationPriceUniversalIdentifier: 'price-1',
          },
        ],
      }),
    ).toEqual([otherPriceOfSameApplication, samePriceOfOtherApplication]);
  });
});
