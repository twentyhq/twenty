import { type Repository } from 'typeorm';

import { BillingSubscriptionItemResolver } from 'src/engine/core-modules/billing/billing-subscription-item.resolver';
import { type BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';
import { type BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { type DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const APPLICATION_UNIVERSAL_IDENTIFIER = '1d5f0c3a-6f0b-4b52-9b7e-3c2f8a4e6d10';
const PRICE_UNIVERSAL_IDENTIFIER = '2e6a1d4b-7a1c-4c63-8c8f-4d3a9b5f7e21';

const workspace = { id: 'workspace-id' } as WorkspaceEntity;

const billingSubscriptionItem = {
  billingProduct: {
    metadata: {
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      applicationPriceUniversalIdentifier: PRICE_UNIVERSAL_IDENTIFIER,
    },
  },
} as unknown as BillingSubscriptionItemEntity;

const buildResolver = (acceptedPrice: { freeQuantity?: number }) => {
  const application = {
    id: 'application-id',
    universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    acceptedBillingPrices: [
      {
        universalIdentifier: PRICE_UNIVERSAL_IDENTIFIER,
        per: 'CONNECTED_ACCOUNT',
        ...acceptedPrice,
      },
    ],
  };

  return new BillingSubscriptionItemResolver(
    {} as Repository<BillingPriceEntity>,
    {
      getOrRecompute: jest.fn().mockResolvedValue({
        flatApplicationMaps: {
          byId: { [application.id]: application },
          idByUniversalIdentifier: {
            [application.universalIdentifier]: application.id,
          },
        },
      }),
    } as unknown as WorkspaceCacheService,
    {} as TwentyConfigService,
    {} as DomainServerConfigService,
  );
};

describe('BillingSubscriptionItemResolver', () => {
  it('returns the free units the workspace accepted', async () => {
    const resolver = buildResolver({ freeQuantity: 3 });

    expect(
      await resolver.applicationPriceFreeQuantity(
        billingSubscriptionItem,
        workspace,
      ),
    ).toBe(3);
    expect(
      await resolver.applicationPricePer(billingSubscriptionItem, workspace),
    ).toBe('CONNECTED_ACCOUNT');
  });

  it('returns no free units when the accepted price has none', async () => {
    expect(
      await buildResolver({}).applicationPriceFreeQuantity(
        billingSubscriptionItem,
        workspace,
      ),
    ).toBeNull();
  });
});
