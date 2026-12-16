import { msg } from '@lingui/core/macro';

import { AppPreview } from '@/app-preview/AppPreview';
import { TalkToUsButton } from '@/contact-cal';

import { HeroBackdrop } from './HeroBackdrop';
import { styled } from '@linaria/react';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { SITE_URLS } from '@/platform/site-urls';
import { APP_PREVIEW_STAGE } from '@/tokens/app-preview/app-preview-stage';
import { GRADIENT, HERO_COMPOSITION } from '@/tokens';
import { Button, SectionShell, HeroIntro } from '@/ui';

const GradientBackdrop = styled.div`
  background: ${GRADIENT.heroGlow};
  inset: 0 -20%;
  position: absolute;
`;

/* The app window is LIFE-SIZE at every viewport (measured on old at five
   widths: fixed 1040x676, centered when it fits, anchored 16px left and
   bleeding off the right edge when it does not — the Linear-class
   presentation; the viewport crops the app, the app never shrinks).
   max() keeps that behavior continuous, no breakpoint. */
const MockupStage = styled.div`
  height: ${APP_PREVIEW_STAGE.windowScene.heightPx}px;
  /* 0px floor = the window anchors at the page gutter when it cannot
     center (old measures 40px in the md band, 16px below — exactly the
     gutter), then bleeds off the right. */
  margin-left: max(
    0px,
    calc((100% - ${APP_PREVIEW_STAGE.windowScene.widthPx}px) / 2)
  );
  margin-top: ${HERO_COMPOSITION.ctaToVisualGapPx}px;
  position: relative;
  width: ${APP_PREVIEW_STAGE.windowScene.widthPx}px;
`;

export function HomeHero() {
  const i18n = getServerI18n();

  return (
    <SectionShell
      background={
        <GradientBackdrop>
          <HeroBackdrop />
        </GradientBackdrop>
      }
      fullBleedBackground
      rhythm="hero"
      scheme="muted"
    >
      <HeroIntro
        actions={
          <>
            <Button
              href={SITE_URLS.appWelcome}
              label={i18n._(msg`Get started`)}
            />
            <TalkToUsButton label={msg`Talk to us`} variant="outlined" />
          </>
        }
        body={i18n._(
          msg`Twenty gives technical teams the building blocks for a custom CRM that meets complex business needs and quickly adapts as the business evolves.`,
        )}
        bodyMeasurePx={540}
        heading={i18n._(msg`Build your Enterprise CRM *at AI Speed*`)}
      />
      <MockupStage data-mockup-stage="">
        <AppPreview />
      </MockupStage>
    </SectionShell>
  );
}
