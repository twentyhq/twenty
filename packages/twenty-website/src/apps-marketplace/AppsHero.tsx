'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';

import { SITE_URLS } from '@/platform/site-urls';
import { HERO_COMPOSITION } from '@/tokens';
import { Button, SectionShell, HeroIntro } from '@/ui';

import { AppsMarkOrbit } from './AppsMarkOrbit';
import { type MarketplaceApp } from './marketplace-app';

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
      <HeroIntro
        actions={
          <>
            <Button href="#all-apps" label={i18n._(msg`Browse apps`)} />
            <Button
              href={SITE_URLS.docsDevelopers}
              label={i18n._(msg`Build an app`)}
              variant="outlined"
            />
          </>
        }
        body={i18n._(
          msg`Every app is reviewed by our team for security and quality. Install one in a click, it's live in your workspace.`,
        )}
        bodyMeasurePx={400}
        heading={i18n._(msg`Apps for\n*Twenty*`)}
      />
      <FieldStage>
        <AppsMarkOrbit apps={apps} />
      </FieldStage>
    </SectionShell>
  );
}
