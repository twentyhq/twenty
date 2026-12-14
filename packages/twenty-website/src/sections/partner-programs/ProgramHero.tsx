import { type MessageDescriptor } from '@lingui/core';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { GRADIENT, HERO_COMPOSITION, mediaUp, RHYTHM, spacing } from '@/tokens';
import { SectionShell } from '@/ui';
import { HeroIntro } from '@/ui/HeroIntro';

import { ProgramHeroUnderMenu } from './ProgramHeroUnderMenu';

const BackdropRoom = styled.div`
  height: calc(
    ${HERO_COMPOSITION.ctaToVisualGapPx}px +
      ${HERO_COMPOSITION.visualBannerHeight} -
      ${spacing(RHYTHM.hero.bottom.base)}
  );

  ${mediaUp('md')} {
    height: calc(
      ${HERO_COMPOSITION.ctaToVisualGapPx}px +
        ${HERO_COMPOSITION.visualBannerHeight} -
        ${spacing(RHYTHM.hero.bottom.md)}
    );
  }
`;

const GradientBackdrop = styled.div`
  background: ${GRADIENT.heroGlow};
  inset: 0 -20%;
  position: absolute;
`;

type ProgramHeroProps = {
  heading: MessageDescriptor;
  body: MessageDescriptor;
  bodyMeasurePx: number;
  actions: ReactNode;
  backdrop: ReactNode;
  scheme?: 'light' | 'muted';
};

export function ProgramHero({
  heading,
  body,
  bodyMeasurePx,
  actions,
  backdrop,
  scheme = 'muted',
}: ProgramHeroProps) {
  const i18n = getServerI18n();

  return (
    <ProgramHeroUnderMenu>
      <SectionShell
        background={
          <>
            <GradientBackdrop />
            {backdrop}
          </>
        }
        fullBleedBackground
        rhythm="hero"
        scheme={scheme}
      >
        <HeroIntro
          actions={actions}
          body={i18n._(body)}
          bodyMeasurePx={bodyMeasurePx}
          heading={i18n._(heading)}
        />
        <BackdropRoom />
      </SectionShell>
    </ProgramHeroUnderMenu>
  );
}
