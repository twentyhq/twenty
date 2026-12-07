'use client';

import { styled } from '@linaria/react';
import { useEffect, useMemo, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { titleCaseFallback } from '@/partners-marketplace/title-case-fallback';
import {
  buildSchemeDeclarations,
  color,
  DURATION,
  EASING,
  FONT_WEIGHT,
  fontFamily,
  fontSize,
  paletteColorNumber,
  type PaletteToken,
  radius,
  REDUCED_MOTION,
  semanticColor,
  spacing,
} from '@/tokens';

import { globeFacingCameraDistance } from './globe-facing-camera-distance';
import { GLOBE_VIEW } from './globe-view';
import { placePointClassName } from './place-point';
import { PLACE_POINT_FEATURED_SCALE } from './place-point-featured-scale';
import { PartnerMark } from './PartnerMark';
import { resolvePartnerCoordinates } from './resolve-partner-coordinates';

// The partners hero globe: the land of Natural Earth (land-mask.png, 0.25°,
// equirectangular) lit from the side, drawn as a halftone of dots, with each
// partner at its city. One partner at a time shows its name.
const LAND_MASK_URL = '/images/partners/hero/land-mask.png';

const Frame = styled.div`
  inset: 0;
  position: absolute;

  canvas {
    cursor: grab;
    display: block;
    height: 100%;
    inset: 0;
    position: absolute;
    width: 100%;
  }

  canvas:active {
    cursor: grabbing;
  }
`;

const Overlay = styled.div`
  inset: 0;
  pointer-events: none;
  position: absolute;
`;

// Placed each frame from the globe: the point's centre at --x / --y.
const Placed = styled.div`
  display: none;
  left: 0;
  opacity: var(--opacity, 0);
  position: absolute;
  top: 0;
  transform: translate(var(--x), var(--y));
`;

// A partner's place: a small blue dot ringed in white, with a wider hit
// area. The one showing its tag sends out a slow ring.
// Positioned and hit-tested here; its look is the shared place point. It
// lies on the sphere as the halftone does: towards the rim it flattens along
// the surface's slope (--tilt, the screen direction of the sphere's normal;
// --squash, how far it faces the camera), so it rides the curve instead of
// sliding over it.
const GlobePoint = styled.span`
  cursor: pointer;
  left: 0;
  pointer-events: auto;
  position: absolute;
  top: 0;
  /* The featured grow eases on its own property; the lie on the sphere
     changes every frame, so it never transitions. */
  scale: var(--point-scale, 1);
  transform: translate(-50%, -50%) rotate(var(--tilt, 0deg))
    scale(var(--squash, 1), 1) rotate(calc(-1 * var(--tilt, 0deg)));
  transition: scale ${DURATION.sm} ${EASING.standard};

  &::before {
    content: '';
    inset: calc(-1 * ${spacing(2)});
    position: absolute;
  }

  ${REDUCED_MOTION} {
    transition: none;
  }
`;

// The directory card's mark, name and mono place line, above the point.
// A light island: on a profile the globe sits in a dark band, where the
// section's ink turns white; the tag keeps its own light scheme.
const Tag = styled.div`
  ${buildSchemeDeclarations('light')}
  align-items: center;
  background-color: ${color('white')};
  border-radius: ${radius(2)};
  bottom: ${spacing(5)};
  display: flex;
  gap: ${spacing(2)};
  left: 0;
  padding: ${spacing(1.5)} ${spacing(3)} ${spacing(1.5)} ${spacing(1.5)};
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;
`;

const TagName = styled.span`
  color: ${semanticColor.ink};
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(3.5)};
  font-weight: ${FONT_WEIGHT.medium};
`;

const TagPlace = styled.span`
  color: ${semanticColor.inkMuted};
  font-family: ${fontFamily('mono')};
  font-size: ${fontSize(3)};
  font-weight: ${FONT_WEIGHT.medium};
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

type GlobePartner = {
  slug: string;
  name: string;
  city: string;
  markUrl: string;
  latitude: number;
  longitude: number;
};

type PartnersGlobeProps = {
  // The dots' colour: blue on the partners hero, the region's on a profile.
  accent?: PaletteToken;
  // A profile turns the globe to its partner's place, [longitude, latitude],
  // and holds it there in place of the hero's slow spin.
  facing?: readonly [number, number];
  // How close a facing globe ends, in globe heights per frame height.
  facingZoom?: number;
  partners: readonly MarketplacePartner[];
};

export function PartnersGlobe({
  accent = 'blue',
  facing,
  facingZoom = GLOBE_VIEW.facingZoom,
  partners,
}: PartnersGlobeProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const placedRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tagRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pointRefs = useRef<(HTMLSpanElement | null)[]>([]);
  // a hovered point holds its tag
  const hoveredRef = useRef<number | null>(null);

  // Only a known city or country gets a point, as on the directory cards.
  const globePartners = useMemo<GlobePartner[]>(
    () =>
      partners.flatMap((partner) => {
        const coordinates = resolvePartnerCoordinates(
          partner.city ?? '',
          partner.country ?? '',
        );
        if (!isDefined(coordinates)) {
          return [];
        }
        const [longitude, latitude] = coordinates;
        return [
          {
            slug: partner.slug,
            name: partner.name,
            city: partner.city || titleCaseFallback(partner.country ?? ''),
            markUrl: partner.profilePictureUrl,
            latitude,
            longitude,
          },
        ];
      }),
    [partners],
  );

  useEffect(() => {
    const frame = frameRef.current;
    if (!isDefined(frame)) {
      return;
    }
    // three stays out of the page's bundle: the globe's drawing loads once
    // the frame is there.
    let isCancelled = false;
    let dispose: (() => void) | undefined;
    void import('@/platform/visuals/halftone/create-dot-globe-session').then(
      ({ createDotGlobeSession }) => {
        if (isCancelled) {
          return;
        }
        dispose = createDotGlobeSession(frame, {
          landMaskUrl: LAND_MASK_URL,
          dotColor: paletteColorNumber(accent),
          radius: GLOBE_VIEW.radius,
          fovDegrees: GLOBE_VIEW.fovDegrees,
          pose: GLOBE_VIEW.pose,
          facing,
          facingDistance: globeFacingCameraDistance(facingZoom),
          places: globePartners,
          placedRefs,
          tagRefs,
          pointRefs,
          hoveredRef,
          featuredPointScale: PLACE_POINT_FEATURED_SCALE,
        });
      },
    );

    return () => {
      isCancelled = true;
      dispose?.();
    };
  }, [accent, facing, facingZoom, globePartners]);

  return (
    <Frame ref={frameRef}>
      <Overlay>
        {globePartners.map((partner, index) => (
          <Placed
            key={partner.slug}
            ref={(element) => {
              placedRefs.current[index] = element;
            }}
          >
            <GlobePoint
              className={placePointClassName}
              onPointerEnter={() => {
                hoveredRef.current = index;
              }}
              onPointerLeave={() => {
                hoveredRef.current = null;
              }}
              ref={(element) => {
                pointRefs.current[index] = element;
              }}
            />
            <Tag
              ref={(element) => {
                tagRefs.current[index] = element;
              }}
              style={{ opacity: 0, visibility: 'hidden' }}
            >
              <PartnerMark
                markUrl={partner.markUrl}
                name={partner.name}
                sizePx={24}
              />
              <TagName>{partner.name}</TagName>
              <TagPlace>{partner.city}</TagPlace>
            </Tag>
          </Placed>
        ))}
      </Overlay>
    </Frame>
  );
}
