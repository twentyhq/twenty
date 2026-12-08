import { msg } from '@lingui/core/macro';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { Eyebrow, SectionShell, HeroIntro } from '@/ui';

export function EnterpriseActivateHero() {
  const i18n = getServerI18n();

  return (
    <SectionShell rhythm="hero" scheme="muted">
      <HeroIntro
        body={i18n._(
          msg`Your checkout is complete. Follow the steps below to copy your license key into your Twenty instance.`,
        )}
        bodyMeasurePx={580}
        eyebrow={<Eyebrow>{i18n._(msg`Self-hosting`)}</Eyebrow>}
        heading={i18n._(msg`Organization *activation*`)}
      />
    </SectionShell>
  );
}
