import { styled } from '@linaria/react';
import NextImage from 'next/image';
import { isDefined } from 'twenty-shared/utils';

import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { cssVariableStyle } from '@/ui';

import { partnerBaseRegion } from './partner-base-region';
import { placePointClassName } from './place-point';
import { PLACE_POINT_FEATURED_SCALE } from './place-point-featured-scale';
import { projectOnGlobeCard } from './project-on-globe-card';
import { REGION_CARD_VIEW } from './region-card-view.data';
import { resolvePartnerCoordinates } from './resolve-partner-coordinates';

const COVER_ASPECT = 1952 / 640;
const PLACE_ZOOM = 1.9;

const MapFrame = styled.div`
  aspect-ratio: ${COVER_ASPECT};
  left: 50%;
  min-height: 100%;
  min-width: 100%;
  pointer-events: none;
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);

  &[data-zoomed] {
    transform: translate(-50%, -50%)
      translate(calc(50% - var(--place-left)), calc(50% - var(--place-top)))
      scale(${PLACE_ZOOM});
    transform-origin: var(--place-left) var(--place-top);
  }
`;

const Point = styled.span`
  left: var(--place-left);
  position: absolute;
  top: var(--place-top);
  transform: translate(-50%, -50%)
    scale(${PLACE_POINT_FEATURED_SCALE / PLACE_ZOOM});
`;

type RegionMapPointProps = {
  partner: MarketplacePartner;
};

const isInsideFrame = (point: { left: number; top: number }): boolean =>
  point.left >= 0 && point.left <= 100 && point.top >= 0 && point.top <= 100;

export function RegionMapPoint({ partner }: RegionMapPointProps) {
  const region = partnerBaseRegion(partner);
  const view = REGION_CARD_VIEW[region];
  const coordinates = resolvePartnerCoordinates({
    city: partner.city ?? '',
    country: partner.country ?? '',
  });
  const projected = isDefined(coordinates)
    ? projectOnGlobeCard({
        place: coordinates,
        center: view.center,
        zoom: view.zoom,
        aspect: COVER_ASPECT,
      })
    : null;
  const place =
    isDefined(projected) && isInsideFrame(projected) ? projected : null;

  return (
    <MapFrame
      data-zoomed={isDefined(place) ? '' : undefined}
      style={
        isDefined(place)
          ? cssVariableStyle({
              '--place-left': `${place.left.toFixed(2)}%`,
              '--place-top': `${place.top.toFixed(2)}%`,
            })
          : undefined
      }
    >
      <NextImage
        alt=""
        fill
        src={`/images/partners/regions/${region.toLowerCase()}-card.webp`}
        unoptimized
      />
      {isDefined(place) && (
        <Point className={placePointClassName} data-featured="" />
      )}
    </MapFrame>
  );
}
