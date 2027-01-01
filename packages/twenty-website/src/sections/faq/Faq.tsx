import { msg } from '@lingui/core/macro';

import { TalkToUsButton } from '@/contact-cal';

import { FaqBackdrop } from './FaqBackdrop';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { SITE_URLS } from '@/platform/site-urls';
import { buildFaqPageJsonLd } from '@/platform/seo/build-faq-page-json-ld';
import { JsonLd } from '@/platform/seo/JsonLd';
import {
  Button,
  Eyebrow,
  Heading,
  SectionIntro,
  SectionShell,
  SectionStack,
  Measure,
  ButtonRow,
} from '@/ui';

import { FAQ_QUESTIONS, type FaqQuestion } from './faq.data';
import { FaqItems } from './FaqItems';

export function Faq({
  questions = FAQ_QUESTIONS.default,
}: {
  questions?: readonly FaqQuestion[];
}) {
  const i18n = getServerI18n();

  return (
    <SectionShell background={<FaqBackdrop />} rhythm="spacious" scheme="dark">
      <JsonLd data={buildFaqPageJsonLd(i18n, questions)} />
      <SectionStack>
        <SectionIntro>
          <Eyebrow>{i18n._(msg`Any Questions?`)}</Eyebrow>
          <Measure maxPx={700}>
            <Heading as="h2" size="lg" weight="light">
              {i18n._(msg`Stop fighting custom. *Start building, with Twenty*`)}
            </Heading>
          </Measure>
          <ButtonRow align="start" gap="sm">
            <Button
              href={SITE_URLS.appWelcome}
              label={i18n._(msg`Get started`)}
            />
            <TalkToUsButton label={msg`Talk to us`} variant="outlined" />
          </ButtonRow>
        </SectionIntro>
        <FaqItems questions={questions} />
      </SectionStack>
    </SectionShell>
  );
}
