import { styled } from '@linaria/react';
import { msg } from '@lingui/core/macro';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { HERO_COMPOSITION } from '@/tokens';
import { SectionShell, HeroIntro } from '@/ui';

import { WhyTwentyVisual } from './WhyTwentyVisual';

const VisualStage = styled.div`
  margin-top: ${HERO_COMPOSITION.ctaToVisualGapPx}px;
  width: 100%;
`;

export function WhyTwentyHero() {
  const i18n = getServerI18n();

  return (
    <SectionShell rhythm="hero" scheme="dark">
      <HeroIntro
        body={i18n._(
          msg`CRM was a database you filled on Fridays. AI turned it into the system that runs your go-to-market. To differentiate, you have to build what your competitors can't buy.`,
        )}
        bodyMeasurePx={480}
        heading={i18n._(msg`The future of CRM is built, *not bought.*`)}
      />
      <VisualStage>
        <WhyTwentyVisual />
      </VisualStage>
    </SectionShell>
  );
}
