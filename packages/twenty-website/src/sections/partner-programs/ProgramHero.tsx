import { type MessageDescriptor } from '@lingui/core';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import {
  GRADIENT,
  HERO_COMPOSITION,
  mediaUp,
  MENU_HEIGHT_PX,
  RHYTHM,
  spacing,
} from '@/tokens';
import { SectionShell } from '@/ui';
import { HeroIntro } from '@/ui/HeroIntro';

const VisualStage = styled.div`
  margin-top: ${HERO_COMPOSITION.ctaToVisualGapPx}px;
  width: 100%;
`;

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

const UnderMenu = styled.div`
  margin-top: -${MENU_HEIGHT_PX}px;

  & > section[data-rhythm] {
    padding-top: calc(${spacing(RHYTHM.hero.top.base)} + ${MENU_HEIGHT_PX}px);

    ${mediaUp('md')} {
      padding-top: calc(${spacing(RHYTHM.hero.top.md)} + ${MENU_HEIGHT_PX}px);
    }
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
  backdrop?: ReactNode;
  visual?: ReactNode;
  scheme?: 'light' | 'muted';
  underMenu?: boolean;
};

export function ProgramHero({
  heading,
  body,
  bodyMeasurePx,
  actions,
  backdrop,
  visual,
  scheme = 'muted',
  underMenu = false,
}: ProgramHeroProps) {
  const i18n = getServerI18n();

  const hero = (
    <SectionShell
      background={
        isDefined(backdrop) ? (
          <>
            <GradientBackdrop />
            {backdrop}
          </>
        ) : undefined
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
      {isDefined(visual) ? (
        <VisualStage>{visual}</VisualStage>
      ) : (
        isDefined(backdrop) && <BackdropRoom />
      )}
    </SectionShell>
  );

  return underMenu ? <UnderMenu>{hero}</UnderMenu> : hero;
}
