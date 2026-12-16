import { cache } from 'react';

import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { getMarketplacePartners } from '@/partners-marketplace/marketplace-partners-source';

import { isPartnersApiConfigured } from './is-partners-api-configured';
import { PARTNERS_SNAPSHOT } from './partners-snapshot.data';

export const loadDirectoryPartners = cache(
  async (): Promise<readonly MarketplacePartner[]> =>
    isPartnersApiConfigured()
      ? await getMarketplacePartners()
      : PARTNERS_SNAPSHOT,
);
