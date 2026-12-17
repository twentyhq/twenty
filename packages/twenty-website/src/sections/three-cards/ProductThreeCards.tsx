import { msg } from '@lingui/core/macro';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import {
  Eyebrow,
  Heading,
  SectionIntro,
  SectionShell,
  SectionStack,
  Measure,
} from '@/ui';

import { CardsGrid } from './CardsGrid';
import { IllustrationCard } from './IllustrationCard';
import { PRODUCT_ILLUSTRATION_CARDS } from './product-three-cards-data';

// The product page's three-cards variant: same section grammar and card
// vocabulary as the home ThreeCards, its own copy and models, no body
// line and no attributions.
export function ProductThreeCards() {
  const i18n = getServerI18n();

  return (
    <SectionShell scheme="light">
      <SectionStack>
        <SectionIntro>
          <Eyebrow>{i18n._(msg`Stop settling for trade-offs.`)}</Eyebrow>
          <Measure maxPx={600}>
            <Heading as="h2" size="lg" weight="light">
              {i18n._(msg`A modern CRM with *an intuitive interface*`)}
            </Heading>
          </Measure>
        </SectionIntro>
        <CardsGrid>
          {PRODUCT_ILLUSTRATION_CARDS.map((card) => (
            <IllustrationCard card={card} key={card.illustration} />
          ))}
        </CardsGrid>
      </SectionStack>
    </SectionShell>
  );
}
