import { msg } from '@lingui/core/macro';
import { type ReactNode } from 'react';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { buildFaqPageJsonLd } from '@/platform/seo/build-faq-page-json-ld';
import { JsonLd } from '@/platform/seo/JsonLd';
import {
  Eyebrow,
  Heading,
  SectionIntro,
  SectionShell,
  SectionStack,
} from '@/ui';
import { Measure } from '@/ui/Measure';
import { ButtonRow } from '@/ui/ButtonRow';

import { BECOME_PARTNER_FAQ_QUESTIONS } from './become-partner-faq.data';
import { FaqBackdrop } from './FaqBackdrop';
import { FaqItems } from './FaqItems';

type BecomePartnerFaqProps = {
  actions: ReactNode;
};

export function BecomePartnerFaq({ actions }: BecomePartnerFaqProps) {
  const i18n = getServerI18n();

  return (
    <SectionShell background={<FaqBackdrop />} rhythm="spacious" scheme="dark">
      <JsonLd data={buildFaqPageJsonLd(i18n, BECOME_PARTNER_FAQ_QUESTIONS)} />
      <SectionStack>
        <SectionIntro>
          <Eyebrow>{i18n._(msg`Questions`)}</Eyebrow>
          <Measure maxPx={700}>
            <Heading as="h2" size="lg" weight="light">
              {i18n._(msg`Becoming *a Twenty integrator*`)}
            </Heading>
          </Measure>
          <ButtonRow align="start" gap="sm">
            {actions}
          </ButtonRow>
        </SectionIntro>
        <FaqItems questions={BECOME_PARTNER_FAQ_QUESTIONS} />
      </SectionStack>
    </SectionShell>
  );
}
