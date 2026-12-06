'use client';

import { styled } from '@linaria/react';
import { useEffect, useMemo, useRef } from 'react';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import {
  HalftoneModel,
  type HalftoneModelProps,
} from '@/platform/visuals/rigs/HalftoneModel';
import {
  color,
  FONT_WEIGHT,
  fontFamily,
  DURATION,
  EASING,
  fontSize,
  GUTTER,
  HERO_COMPOSITION,
  mediaUp,
  paletteColorNumber,
  radius,
  RHYTHM,
  semanticColor,
  spacing,
} from '@/tokens';

import { readAppLogoInk } from './app-logo-ink';
import { type MarketplaceApp } from './marketplace-app';

// The apps hero: the Twenty mark, extruded and drawn in the home's halftone
// dots, with the marketplace's apps turning around it on a tilted ring (the
// orbit's labels: logo and name, repeated so the ring reads as plenty). The
// ring's path is a fine line that passes behind the mark and barely rocks
// as it turns; its far side fades out so it never crowds the mark. Drag to
// turn it.

const RINGS = [
  { radius: 6.4, tilt: -0.2, height: 0.2, speed: 1 },
  { radius: 8.2, tilt: 0.16, height: -0.2, speed: -0.8 },
];

type Slot = { ring: number; angle: number; app: number };

// Each app twice, once on each ring: the outer ring runs the same list
// shifted by half, so an app's two copies never sit near each other.
const buildSlots = (appCount: number): Slot[] =>
  RINGS.flatMap((_ring, ring) =>
    Array.from({ length: appCount }, (_, position) => ({
      ring,
      // offset so the two rings' apps don't line up
      angle: ((position + ring * 0.5) / Math.max(appCount, 1)) * Math.PI * 2,
      app: (position + ring * Math.floor(appCount / 2)) % appCount,
    })),
  );

// Twenty's logo as the site draws its objects (the partners services, the
// home cards): a model in the site's band halftone, the 20 cut through it.
const MARK_MODEL_URL = '/models/twenty-logo.glb';
const MARK_MODEL_SETTINGS = {
  previewDistance: 4.5,
  lighting: {
    intensity: 1.5,
    fillIntensity: 0.48,
    ambientIntensity: 0.3,
    angleDegrees: 53,
    height: 2,
  },
  material: {
    surface: 'solid',
    color: 0xd4d0c8,
    roughness: 0.42,
    metalness: 0.15,
  },
  halftone: {
    variant: 'band',
    // finer than the services' 14: the mark sits among fine rings
    scale: 10,
    power: 0.4,
    width: 0.5,
    dashColor: paletteColorNumber('blue'),
    hoverDashColor: paletteColorNumber('blue'),
  },
  // it floats and drifts a little, as a held object would, never far
  // enough to lose the 20
  animation: {
    autoRotateEnabled: false,
    autoWobble: 0.04,
    floatEnabled: true,
    floatSpeed: 0.9,
    floatAmplitude: 0.05,
    driftAmount: 14,
    followDragEnabled: false,
    springReturnEnabled: true,
    springDamping: 0.6,
    springStrength: 0.06,
  },
} satisfies HalftoneModelProps['settings'];
// At that distance the logo fills this share of its frame (measured on
// the drawn logo).
const MARK_MODEL_FILL = 0.7;
const MARK_PERSPECTIVE_PX = 800;
// The hero's banner: full bleed, it closes the hero (the partners globe's
// frame). Height follows the width, within bounds.
const Banner = styled.div`
  height: ${HERO_COMPOSITION.visualBannerHeight};
  margin-bottom: calc(-1 * ${spacing(RHYTHM.hero.bottom.base)});
  margin-inline: calc(-1 * ${spacing(GUTTER.base)});
  cursor: grab;
  isolation: isolate;
  overflow: hidden;
  position: relative;
  touch-action: pan-y;

  &:active {
    cursor: grabbing;
  }

  ${mediaUp('md')} {
    margin-bottom: calc(-1 * ${spacing(RHYTHM.hero.bottom.md)});
    margin-inline: calc(-1 * ${spacing(GUTTER.md)});
  }

  canvas {
    display: block;
    height: 100%;
    inset: 0;
    position: absolute;
    width: 100%;
  }
`;

// The logo's own canvas, under the rings: sized and placed each frame on
// the mark's place in the scene (--mark-x / --mark-y / --mark-size).
const MarkLayer = styled.div`
  height: var(--mark-size, 0);
  left: var(--mark-x, 50%);
  pointer-events: none;
  position: absolute;
  top: var(--mark-y, 50%);
  transform: translate(-50%, -50%) perspective(${MARK_PERSPECTIVE_PX}px)
    rotateY(var(--mark-lean, 0deg));
  width: var(--mark-size, 0);
  z-index: -1;
`;

// The apps themselves are drawn in the scene (see below), so the logo
// hides them as it hides the rings. This is only where the hovered app's
// name shows, placed each frame on that app (--x / --y).
const AppLabel = styled.div`
  display: none;
  height: ${spacing(8.5)};
  left: 0;
  pointer-events: none;
  position: absolute;
  top: 0;
  transform: translate(var(--x), var(--y)) translate(-50%, -50%);
  width: ${spacing(8.5)};
  will-change: transform;
`;

// The app's name, above it, on hover only.
const AppName = styled.span`
  background-color: ${color('white')};
  border-radius: ${radius(1.5)};
  bottom: calc(100% + ${spacing(1.5)});
  color: ${semanticColor.ink};
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(3.5)};
  font-weight: ${FONT_WEIGHT.medium};
  left: 50%;
  line-height: 1;
  opacity: 0;
  padding: ${spacing(1.5)} ${spacing(2)};
  pointer-events: none;
  position: absolute;
  transform: translate(-50%, ${spacing(1)});
  transition:
    opacity ${DURATION.sm} ${EASING.standard},
    transform ${DURATION.sm} ${EASING.standard};
  white-space: nowrap;

  ${AppLabel}[data-shown] & {
    opacity: 1;
    transform: translate(-50%, 0);
  }
`;

type AppsMarkOrbitProps = {
  apps: readonly MarketplaceApp[];
};

// Over the scene, for what is placed on it; the pointer goes through.
const Overlay = styled.div`
  inset: 0;
  pointer-events: none;
  position: absolute;
`;

export function AppsMarkOrbit({ apps }: AppsMarkOrbitProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  // each logo once, even when the list repeats an app
  const appsWithLogo = useMemo(
    () =>
      apps.filter(
        (app, index) =>
          isNonEmptyString(app.logoUrl) &&
          apps.findIndex((other) => other.logoUrl === app.logoUrl) === index,
      ),
    [apps],
  );
  const slots = useMemo(
    () => buildSlots(appsWithLogo.length),
    [appsWithLogo.length],
  );

  useEffect(() => {
    const frame = frameRef.current;
    if (!isDefined(frame) || appsWithLogo.length === 0) return;
    // three stays out of the page's bundle: the orbit's drawing loads once
    // the frame is there.
    let isCancelled = false;
    let dispose: (() => void) | undefined;
    void import('@/platform/visuals/halftone/create-mark-orbit-session').then(
      ({ createMarkOrbitSession }) => {
        if (isCancelled) return;
        dispose = createMarkOrbitSession(frame, {
          rings: RINGS,
          slots,
          apps: appsWithLogo,
          labelRefs,
          markModelFill: MARK_MODEL_FILL,
          readLogoInk: readAppLogoInk,
        });
      },
    );

    return () => {
      isCancelled = true;
      dispose?.();
    };
  }, [appsWithLogo, slots]);

  if (appsWithLogo.length === 0) {
    return null;
  }

  return (
    <Banner aria-hidden ref={frameRef}>
      <MarkLayer>
        <HalftoneModel
          modelUrl={MARK_MODEL_URL}
          // the hero's centre: drawn with the page, not after the rings
          priority
          settings={MARK_MODEL_SETTINGS}
        />
      </MarkLayer>
      <Overlay>
        {slots.map((slot, index) => {
          const app = appsWithLogo[slot.app];
          return (
            <AppLabel
              key={`${slot.ring}-${app.slug}`}
              ref={(element) => {
                labelRefs.current[index] = element;
              }}
            >
              <AppName>{app.name}</AppName>
            </AppLabel>
          );
        })}
      </Overlay>
    </Banner>
  );
}
