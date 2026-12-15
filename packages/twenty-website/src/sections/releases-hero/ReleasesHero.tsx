import { styled } from '@linaria/react';
import { msg } from '@lingui/core/macro';

import { GitHubMark } from '@/icons';
import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { GRADIENT, HERO_COMPOSITION } from '@/tokens';
import { Button, SectionShell, HeroIntro } from '@/ui';

import { ReleasesVisual } from './ReleasesVisual';

const GradientBackdrop = styled.div`
  background: ${GRADIENT.heroGlow};
  inset: 0 -20%;
  position: absolute;
`;

const VisualStage = styled.div`
  margin-top: ${HERO_COMPOSITION.ctaToVisualGapPx}px;
  width: 100%;
`;

export function ReleasesHero() {
  const i18n = getServerI18n();

  return (
    <SectionShell
      background={<GradientBackdrop />}
      rhythm="hero"
      scheme="light"
    >
      <HeroIntro
        actions={
          <>
            <Button
              href="https://github.com/twentyhq/twenty/releases"
              label={i18n._(msg`Technical notes`)}
              leadingIcon={<GitHubMark size={14} />}
              variant="outlined"
            />
          </>
        }
        body={i18n._(
          msg`Discover the newest features and improvements in Twenty, the #1 Open Source CRM.`,
        )}
        bodyMeasurePx={400}
        heading={i18n._(msg`Latest\n*Releases*`)}
      />
      <VisualStage>
        <ReleasesVisual />
      </VisualStage>
    </SectionShell>
  );
}
