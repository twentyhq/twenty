import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { collectPlanApplicationPriceInclusions } from 'src/engine/core-modules/billing/utils/collect-plan-application-price-inclusions.util';

const APPLICATION_ID = '5d0f6c1e-7b1a-4a53-9a0e-4f2f6c3b8d11';
const PRICE_ID = '5d0f6c1e-7b1a-4a53-9a0e-4f2f6c3b8d12';

const buildBaseProduct = (metadata: Record<string, string>) => ({
  active: true,
  metadata: { productKey: BillingProductKey.BASE_PRODUCT, ...metadata },
});

const includePrice = (planApplicationPrice: object) => ({
  [`app:${APPLICATION_ID}`]: JSON.stringify({
    prices: { [PRICE_ID]: planApplicationPrice },
  }),
});

const collect = (baseProducts: ReturnType<typeof buildBaseProduct>[]) =>
  collectPlanApplicationPriceInclusions([
    { planKey: BillingPlanKey.ORGANIZATION_V3, baseProducts },
  ]);

describe('collectPlanApplicationPriceInclusions', () => {
  it('should default the terms a plan leaves out', () => {
    expect(
      collect([buildBaseProduct(includePrice({ includedPerWorkspace: 5 }))]),
    ).toEqual([
      {
        planKey: BillingPlanKey.ORGANIZATION_V3,
        applicationUniversalIdentifier: APPLICATION_ID,
        priceUniversalIdentifier: PRICE_ID,
        includedPerWorkspaceMember: 0,
        includedPerWorkspace: 5,
        isFullyIncluded: false,
      },
    ]);
  });

  it('should read the product on sale rather than a legacy one', () => {
    expect(
      collect([
        buildBaseProduct({
          isLegacy: 'true',
          ...includePrice({ includedPerWorkspace: 5 }),
        }),
        buildBaseProduct(includePrice({ isFullyIncluded: true })),
      ]),
    ).toEqual([
      expect.objectContaining({
        includedPerWorkspace: 0,
        isFullyIncluded: true,
      }),
    ]);
  });

  it('should skip a plan without base product and invalid metadata', () => {
    expect(collect([])).toEqual([]);
    expect(
      collect([buildBaseProduct({ [`app:${APPLICATION_ID}`]: 'not json' })]),
    ).toEqual([]);
  });
});
