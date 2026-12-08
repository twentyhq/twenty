'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';

import { type ReactNode } from 'react';

import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { GUTTER, HERO_COMPOSITION, mediaUp, RHYTHM, spacing } from '@/tokens';
import { SectionShell, HeroIntro } from '@/ui';

import { PartnersGlobe } from './PartnersGlobe';

const GlobeBanner = styled.div`
  --partners-globe-size: clamp(560px, 100vw, 1100px);
  height: ${HERO_COMPOSITION.visualBannerHeight};
  margin-bottom: calc(-1 * ${spacing(RHYTHM.hero.bottom.base)});
  margin-inline: calc(-1 * ${spacing(GUTTER.base)});
  margin-top: ${HERO_COMPOSITION.ctaToVisualGapPx}px;
  overflow: visible;
  position: relative;

  ${mediaUp('md')} {
    margin-bottom: calc(-1 * ${spacing(RHYTHM.hero.bottom.md)});
    margin-inline: calc(-1 * ${spacing(GUTTER.md)});
  }
`;

const GlobeBox = styled.div`
  aspect-ratio: 1;
  left: 50%;
  position: absolute;
  top: calc(var(--partners-globe-size) * -0.03);
  transform: translateX(-50%);
  width: var(--partners-globe-size);
`;

type PartnersHeroProps = {
  actions: ReactNode;
  partners: readonly MarketplacePartner[];
};

export function PartnersHero({ actions, partners }: PartnersHeroProps) {
  const { i18n } = useLingui();

  return (
    <SectionShell rhythm="hero" scheme="muted">
      <HeroIntro
        actions={actions}
        body={i18n._(
          msg`Certified partners who set up your CRM to match how your company works, from the migration to the custom apps.`,
        )}
        bodyMeasurePx={520}
        heading={i18n._(msg`Hire the people who *build on Twenty*`)}
      />
      <GlobeBanner aria-hidden>
        <GlobeBox>
          <PartnersGlobe partners={partners} />
        </GlobeBox>
      </GlobeBanner>
    </SectionShell>
  );
}
