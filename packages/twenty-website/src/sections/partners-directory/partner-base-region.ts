import { isDefined } from 'twenty-shared/utils';

import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { type ServedGeo } from '@/partners-marketplace/served-geos';

import { resolvePartnerCoordinates } from './resolve-partner-coordinates';
import { worldRegionOfCell } from './world-region-of-cell';

export const partnerBaseRegion = (partner: MarketplacePartner): ServedGeo => {
  const base = resolvePartnerCoordinates({
    city: partner.city ?? '',
    country: partner.country ?? '',
    regions: partner.region,
  });

  return (
    (isDefined(base)
      ? worldRegionOfCell({ longitude: base[0], latitude: base[1] })
      : null) ??
    partner.region[0] ??
    'EUROPE'
  );
};
