import { msg } from '@lingui/core/macro';
import { styled } from '@linaria/react';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { GRADIENT } from '@/tokens';
import { SectionShell, HeroIntro } from '@/ui';

const GradientBackdrop = styled.div`
  background: ${GRADIENT.heroGlow};
  inset: 0 -20%;
  position: absolute;
`;

export function CustomersHero() {
  const i18n = getServerI18n();

  return (
    <SectionShell
      background={<GradientBackdrop />}
      rhythm="hero"
      scheme="muted"
    >
      <HeroIntro
        body={i18n._(
          msg`Real stories from real teams about how they shaped Twenty to fit their workflow and accelerated their growth.`,
        )}
        bodyMeasurePx={400}
        heading={i18n._(msg`See how teams\nbuild *on Twenty*`)}
      />
    </SectionShell>
  );
}
