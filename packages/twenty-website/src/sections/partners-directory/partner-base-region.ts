import { isDefined } from 'twenty-shared/utils';

import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { type ServedGeo } from '@/partners-marketplace/served-geos';

import { resolvePartnerCoordinates } from './resolve-partner-coordinates';
import { worldRegionOfCell } from './world-region-of-cell';

const UNLOCATED_PARTNER_REGION: ServedGeo = 'EUROPE';

export const partnerBaseRegion = (partner: MarketplacePartner): ServedGeo => {
  const base = resolvePartnerCoordinates({
    city: partner.city ?? '',
    country: partner.country ?? '',
    regions: partner.region,
  });

  const located = isDefined(base)
    ? worldRegionOfCell({ longitude: base[0], latitude: base[1] })
    : null;
  const region = located ?? partner.region[0];
  if (isDefined(region)) {
    return region;
  }

  console.error(
    `[partners] ${partner.slug} has no known place or served region; shown under ${UNLOCATED_PARTNER_REGION}`,
  );

  return UNLOCATED_PARTNER_REGION;
};
