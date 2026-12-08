'use client';

import { styled } from '@linaria/react';
import { useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useMenuStyleWriter } from '@/platform/menu-style';
import {
  HalftoneImageBackdrop,
  type HalftoneImageBackdropProps,
} from '@/platform/visuals/rigs/HalftoneImageBackdrop';
import {
  DURATION,
  EASING,
  HERO_COMPOSITION,
  MENU_HEIGHT_PX,
  paletteColorNumber,
  REDUCED_MOTION,
  semanticColor,
} from '@/tokens';

import { INTEGRATOR_HERO_BACKDROP } from './integrator-hero-backdrop';

const SCENE_IMAGE = {
  url: '/images/partners/program-hero/integrator-scene.webp',
  aspectRatio: '2410 / 1000',
  heightShare: 1.08,
  overhang: 0.14,
} as const;

const SCENE_SETTINGS: HalftoneImageBackdropProps['settings'] = {
  ...INTEGRATOR_HERO_BACKDROP.settings,
  imageFit: 'contain',
  halftone: {
    ...INTEGRATOR_HERO_BACKDROP.settings.halftone,
    scale:
      INTEGRATOR_HERO_BACKDROP.settings.halftone.scale /
      SCENE_IMAGE.heightShare,
    dashColor: paletteColorNumber('blue'),
  },
  wave: { ...INTEGRATOR_HERO_BACKDROP.settings.wave, enabled: false },
};

const Backdrop = styled.div`
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  position: absolute;
`;

const Scene = styled.div`
  animation: sceneIn ${DURATION.lg} ${EASING.gentle} ${DURATION.md} both;
  aspect-ratio: 2400 / 820;
  bottom: 0;
  left: 50%;
  position: absolute;
  transform: translateX(-50%);
  width: calc(${HERO_COMPOSITION.visualBannerHeight} * 3.3);

  @keyframes sceneIn {
    from {
      opacity: 0;
    }
  }

  ${REDUCED_MOTION} {
    animation: none;
  }
`;

const Picture = styled.div`
  aspect-ratio: ${SCENE_IMAGE.aspectRatio};
  bottom: -${SCENE_IMAGE.overhang * 100}%;
  height: ${SCENE_IMAGE.heightShare * 100}%;
  left: 50%;
  position: absolute;
  transform: translateX(-50%);
`;

export function IntegratorNetworkScene() {
  const frameRef = useRef<HTMLDivElement>(null);
  const setMenuBackground = useMenuStyleWriter()?.setBackground;

  useEffect(() => {
    if (!isDefined(setMenuBackground)) {
      return;
    }
    const hero = frameRef.current?.closest('section');
    const surface = isDefined(hero)
      ? getComputedStyle(hero).backgroundColor
      : semanticColor.surface;
    const update = () => {
      const opaque = Math.min(Math.max(window.scrollY / MENU_HEIGHT_PX, 0), 1);
      setMenuBackground(
        opaque === 1
          ? null
          : `color-mix(in srgb, ${surface} ${Math.round(opaque * 100)}%, transparent)`,
      );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      setMenuBackground(null);
    };
  }, [setMenuBackground]);

  return (
    <Backdrop aria-hidden ref={frameRef}>
      <Scene>
        <Picture>
          <HalftoneImageBackdrop
            imageUrl={SCENE_IMAGE.url}
            priority
            settings={SCENE_SETTINGS}
          />
        </Picture>
      </Scene>
    </Backdrop>
  );
}
