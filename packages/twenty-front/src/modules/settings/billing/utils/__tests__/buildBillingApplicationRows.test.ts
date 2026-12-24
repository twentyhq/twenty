import { buildBillingApplicationRows } from '@/settings/billing/utils/buildBillingApplicationRows';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

const WHATSAPP_SUBSCRIPTION_ITEM = {
  id: 'whatsapp-item',
  quantity: 2,
  unitAmount: 1000,
  applicationName: 'WhatsApp',
  applicationLogoUrl: null,
  applicationPricePer: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
};

const WHATSAPP_INCLUSION = {
  billingSubscriptionItemId: 'whatsapp-item',
  applicationId: 'whatsapp',
  applicationName: 'WhatsApp',
  priceUniversalIdentifier: 'whatsapp-price',
  pricePer: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
  freeQuantity: 0,
  includedInPlanQuantity: 3,
};

const OWNERS = [
  { userWorkspaceId: 'jane', name: 'Jane Doe', connectedAccountCount: 5 },
];

describe('buildBillingApplicationRows', () => {
  it('completes a billed app with what its plan includes', () => {
    expect(
      buildBillingApplicationRows({
        applicationSubscriptionItems: [WHATSAPP_SUBSCRIPTION_ITEM],
        applicationInclusions: [WHATSAPP_INCLUSION],
        connectedAccountOwnersBySubscriptionItemId: new Map([
          ['whatsapp-item', OWNERS],
        ]),
      }),
    ).toEqual([
      expect.objectContaining({
        id: 'whatsapp-item',
        billedQuantity: 2,
        includedInPlanQuantity: 3,
        unitAmount: 1000,
        connectedAccountOwners: OWNERS,
      }),
    ]);
  });

  it('lists an app without subscription item as not billed', () => {
    expect(
      buildBillingApplicationRows({
        applicationSubscriptionItems: [],
        applicationInclusions: [
          { ...WHATSAPP_INCLUSION, billingSubscriptionItemId: null },
        ],
        connectedAccountOwnersBySubscriptionItemId: new Map(),
      }),
    ).toEqual([
      expect.objectContaining({
        applicationName: 'WhatsApp',
        billedQuantity: 0,
        includedInPlanQuantity: 3,
        unitAmount: 0,
      }),
    ]);
  });

  it('shows billed quantities alone while inclusions are missing', () => {
    expect(
      buildBillingApplicationRows({
        applicationSubscriptionItems: [WHATSAPP_SUBSCRIPTION_ITEM],
        applicationInclusions: [],
        connectedAccountOwnersBySubscriptionItemId: new Map(),
      }),
    ).toEqual([
      expect.objectContaining({
        billedQuantity: 2,
        freeQuantity: 0,
        includedInPlanQuantity: 0,
      }),
    ]);
  });
});
