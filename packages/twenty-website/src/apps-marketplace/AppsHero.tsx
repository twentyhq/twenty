'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';

import { SITE_URLS } from '@/platform/site-urls';
import { HERO_COMPOSITION, spacing } from '@/tokens';
import { Body, Button, Heading, HeadingPair, SectionShell } from '@/ui';

import { AppsMarkOrbit } from './AppsMarkOrbit';
import { type MarketplaceApp } from './marketplace-app';

// The home hero's stack: centred copy, then CTAs, one 32px gap.
const IntroStack = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  text-align: center;
  width: 100%;

  & > * + * {
    margin-top: ${spacing(8)};
  }
`;

const HeadingMeasure = styled.div`
  max-width: ${HERO_COMPOSITION.headingMeasurePx}px;
  width: 100%;
`;

const BodyMeasure = styled.div`
  margin-inline: auto;
  max-width: ${HERO_COMPOSITION.bodyMeasurePx}px;
`;

const CtaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${spacing(3)};
  justify-content: center;
`;

// Under the actions, the apps turning around the Twenty mark close the hero.
const FieldStage = styled.div`
  margin-top: ${HERO_COMPOSITION.ctaToVisualGapPx}px;
  width: 100%;
`;

type AppsHeroProps = {
  apps: readonly MarketplaceApp[];
};

export function AppsHero({ apps }: AppsHeroProps) {
  const { i18n } = useLingui();

  return (
    <SectionShell rhythm="hero" scheme="muted">
      <IntroStack data-apps-stage-copy="">
        <HeadingPair>
          <HeadingMeasure>
            <Heading as="h1" size="lg" weight="light">
              {i18n._(msg`Apps for\n*Twenty*`)}
            </Heading>
          </HeadingMeasure>
          <BodyMeasure>
            <Body muted size="sm">
              {i18n._(
                msg`Every app is reviewed by our team for security and quality. Install one in a click, it's live in your workspace.`,
              )}
            </Body>
          </BodyMeasure>
        </HeadingPair>
        <CtaRow>
          <Button href="#all-apps" label={i18n._(msg`Browse apps`)} />
          <Button
            href={SITE_URLS.docsDevelopers}
            label={i18n._(msg`Build an app`)}
            variant="outlined"
          />
        </CtaRow>
      </IntroStack>
      <FieldStage>
        <AppsMarkOrbit apps={apps} />
      </FieldStage>
    </SectionShell>
  );
}
