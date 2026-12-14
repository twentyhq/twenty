'use client';

import { styled } from '@linaria/react';

import {
  HalftoneImageBackdrop,
  type HalftoneImageBackdropProps,
} from '@/platform/visuals/rigs/HalftoneImageBackdrop';
import {
  DURATION,
  EASING,
  HERO_COMPOSITION,
  paletteColorNumber,
  REDUCED_MOTION,
} from '@/tokens';
import { cssVariableStyle } from '@/ui/css-variable-style';

import { PROGRAM_HERO_BACKDROP } from './program-hero-backdrop';

const SCENE_IMAGE = {
  heightShare: 1.08,
  overhang: 0.14,
} as const;

const SCENE_SETTINGS: HalftoneImageBackdropProps['settings'] = {
  ...PROGRAM_HERO_BACKDROP.settings,
  imageFit: 'contain',
  halftone: {
    ...PROGRAM_HERO_BACKDROP.settings.halftone,
    scale:
      PROGRAM_HERO_BACKDROP.settings.halftone.scale / SCENE_IMAGE.heightShare,
    dashColor: paletteColorNumber('blue'),
  },
  wave: { ...PROGRAM_HERO_BACKDROP.settings.wave, enabled: false },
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
  aspect-ratio: var(--scene-aspect-ratio);
  bottom: -${SCENE_IMAGE.overhang * 100}%;
  height: ${SCENE_IMAGE.heightShare * 100}%;
  left: 50%;
  position: absolute;
  transform: translateX(-50%);
`;

type ProgramHeroSceneProps = {
  imageUrl: string;
  aspectRatio: string;
  contrast: number;
};

export function ProgramHeroScene({
  imageUrl,
  aspectRatio,
  contrast,
}: ProgramHeroSceneProps) {
  return (
    <Backdrop aria-hidden>
      <Scene>
        <Picture
          style={cssVariableStyle({ '--scene-aspect-ratio': aspectRatio })}
        >
          <HalftoneImageBackdrop
            imageUrl={imageUrl}
            priority
            settings={{ ...SCENE_SETTINGS, contrast }}
          />
        </Picture>
      </Scene>
    </Backdrop>
  );
}
