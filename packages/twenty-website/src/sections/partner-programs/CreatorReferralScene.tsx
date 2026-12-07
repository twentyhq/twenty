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

import { CREATOR_HERO_BACKDROP } from './creator-hero-backdrop';

// The creators hero: a creator at work at their desk, the camera and its
// light on the left, the microphone on the right. One silver image made as a
// single scene (one camera, one light, one scale), in the site's halftone.
// The scene is taller than the banner: the hero's foot cuts the desk's legs
// and the chair, so it stands on the frame's edge and nothing floats.
const SCENE_IMAGE = {
  url: '/images/partners/hero/creator-scene.webp',
  aspectRatio: '2210 / 1000',
  // the image's height, and how far its foot runs past the hero's, as
  // shares of the scene's band: the desk's legs and the chair are cut off
  heightShare: 1.08,
  overhang: 0.14,
} as const;

// The halftone is laid on the image's own frame, taller than the band: its
// cells grow by that share so the line spacing matches the site's.
const SCENE_SETTINGS: HalftoneImageBackdropProps['settings'] = {
  ...CREATOR_HERO_BACKDROP.settings,
  imageFit: 'contain',
  // the creator and the screen behind them are close greys in the image:
  // more contrast keeps their head apart from it
  contrast: 1.6,
  halftone: {
    ...CREATOR_HERO_BACKDROP.settings.halftone,
    scale:
      CREATOR_HERO_BACKDROP.settings.halftone.scale / SCENE_IMAGE.heightShare,
    dashColor: paletteColorNumber('blue'),
  },
  // the scene holds still
  wave: { ...CREATOR_HERO_BACKDROP.settings.wave, enabled: false },
};

// The hero's backdrop: the banner's room under the copy.
const Backdrop = styled.div`
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  position: absolute;
`;

// The scene's frame: a wide band set on the hero's foot, centred.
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

// The image in the band: centred, its foot past the hero's.
const Picture = styled.div`
  aspect-ratio: ${SCENE_IMAGE.aspectRatio};
  bottom: -${SCENE_IMAGE.overhang * 100}%;
  height: ${SCENE_IMAGE.heightShare * 100}%;
  left: 50%;
  position: absolute;
  transform: translateX(-50%);
`;

export function CreatorReferralScene() {
  const frameRef = useRef<HTMLDivElement>(null);
  const setMenuBackground = useMenuStyleWriter()?.setBackground;

  // The hero runs up under the menu: the menu lets it show at the top of
  // the page and takes the hero's own surface over the first scroll. The
  // menu's background is set from the page root, where the surface token is
  // the default one, so the hero's colour is read from the hero itself.
  useEffect(() => {
    if (!isDefined(setMenuBackground)) return;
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
