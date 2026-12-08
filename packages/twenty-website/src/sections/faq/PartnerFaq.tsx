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
  Measure,
  ButtonRow,
} from '@/ui';

import { FaqBackdrop } from './FaqBackdrop';
import { FaqItems } from './FaqItems';
import { PARTNER_FAQ_QUESTIONS } from './partner-faq.data';

type PartnerFaqProps = {
  actions: ReactNode;
};

export function PartnerFaq({ actions }: PartnerFaqProps) {
  const i18n = getServerI18n();

  return (
    <SectionShell background={<FaqBackdrop />} rhythm="spacious" scheme="dark">
      <JsonLd data={buildFaqPageJsonLd(i18n, PARTNER_FAQ_QUESTIONS)} />
      <SectionStack>
        <SectionIntro>
          <Eyebrow>{i18n._(msg`Questions`)}</Eyebrow>
          <Measure maxPx={700}>
            <Heading as="h2" size="lg" weight="light">
              {i18n._(msg`Working with *a Twenty partner*`)}
            </Heading>
          </Measure>
          <ButtonRow align="start" gap="sm">
            {actions}
          </ButtonRow>
        </SectionIntro>
        <FaqItems questions={PARTNER_FAQ_QUESTIONS} />
      </SectionStack>
    </SectionShell>
  );
}
