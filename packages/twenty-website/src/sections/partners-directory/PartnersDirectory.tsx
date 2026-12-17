'use client';

import { msg, plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
import { type ReactNode, useMemo } from 'react';

import { type FilterCriteria } from '@/partners-marketplace/filter-criteria';
import { filterPartners } from '@/partners-marketplace/filter-partners';
import { MARKETPLACE_COPY } from '@/partners-marketplace/marketplace-copy';
import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { PARTNER_SCOPE_LABELS } from '@/partners-marketplace/partner-scope-labels';
import { PARTNER_SCOPES } from '@/partners-marketplace/partner-scopes';
import { SERVED_GEO_LABELS } from '@/partners-marketplace/served-geo-labels';
import { SERVED_GEOS } from '@/partners-marketplace/served-geos';
import { SPOKEN_LANGUAGE_LABELS } from '@/partners-marketplace/spoken-language-labels';
import { SPOKEN_LANGUAGES } from '@/partners-marketplace/spoken-languages';
import { PARTNER_DIRECTORY_ANCHOR_ID } from '@/platform/routing/partner-directory-anchor-id';
import { MENU_HEIGHT_PX, spacing, SECTION_HEADER_MEASURE_PX } from '@/tokens';
import {
  Body,
  CardGrid,
  EmptyState,
  Eyebrow,
  FilterBar,
  FilterEmptyState,
  type FilterFacet,
  Heading,
  SectionIntro,
  SectionShell,
  SectionStack,
  useUrlFilters,
} from '@/ui';

import { PartnerCard } from './PartnerCard';
import { PartnerCardSkeleton } from './PartnerCardSkeleton';

const Header = styled.div`
  max-width: ${SECTION_HEADER_MEASURE_PX}px;
  scroll-margin-top: ${MENU_HEIGHT_PX}px;

  &:focus {
    outline: none;
  }
`;

const SKELETON_CARD_COUNT = 6;

const PARTNER_FILTER_VALUES = {
  regions: SERVED_GEOS,
  languages: SPOKEN_LANGUAGES,
  categories: PARTNER_SCOPES,
};

type PresentValuesArgs<Value extends string> = {
  vocabulary: readonly Value[];
  partners: readonly MarketplacePartner[];
  read: (partner: MarketplacePartner) => readonly Value[];
};

const presentValues = <Value extends string>({
  vocabulary,
  partners,
  read,
}: PresentValuesArgs<Value>): Value[] => {
  const present = new Set(partners.flatMap(read));
  return vocabulary.filter((value) => present.has(value));
};

const Listing = styled.div`
  && {
    margin-top: ${spacing(10)};
  }
`;

const Results = styled.div`
  margin-top: ${spacing(6)};
`;

type PartnersDirectoryProps = {
  isLoading?: boolean;
  matchCta: ReactNode;
  partners: readonly MarketplacePartner[];
};

export function PartnersDirectory({
  isLoading = false,
  matchCta,
  partners,
}: PartnersDirectoryProps) {
  const { i18n } = useLingui();
  const { clearAll, hasAny, selected, toggle } = useUrlFilters(
    PARTNER_FILTER_VALUES,
  );

  const criteria: FilterCriteria = selected;
  const visiblePartners = useMemo(
    () => filterPartners(partners, criteria),
    [partners, criteria],
  );

  const facets: FilterFacet[] = [
    {
      key: 'regions',
      label: i18n._(msg`Regions`),
      options: presentValues({
        vocabulary: SERVED_GEOS,
        partners,
        read: (partner) => partner.region,
      }).map((value) => ({ label: i18n._(SERVED_GEO_LABELS[value]), value })),
      selected: criteria.regions,
    },
    {
      key: 'languages',
      label: i18n._(msg`Languages`),
      options: presentValues({
        vocabulary: SPOKEN_LANGUAGES,
        partners,
        read: (partner) => partner.languagesSpoken,
      }).map((value) => ({
        label: i18n._(SPOKEN_LANGUAGE_LABELS[value]),
        value,
      })),
      selected: criteria.languages,
    },
    {
      key: 'categories',
      label: i18n._(MARKETPLACE_COPY.partnerScopeHeading),
      options: presentValues({
        vocabulary: PARTNER_SCOPES,
        partners,
        read: (partner) => partner.partnerScope,
      }).map((value) => ({
        label: i18n._(PARTNER_SCOPE_LABELS[value]),
        value,
      })),
      selected: criteria.categories,
    },
  ];

  const total = partners.length;
  const resultCount = hasAny
    ? i18n._(msg`${visiblePartners.length} of ${total} partners`)
    : i18n._(msg`${plural(total, { one: '# partner', other: '# partners' })}`);

  const renderResults = () => {
    if (visiblePartners.length === 0) {
      return (
        <FilterEmptyState
          onClearAll={clearAll}
          title={i18n._(msg`No partners match your filters`)}
        />
      );
    }

    return (
      <CardGrid>
        {visiblePartners.map((partner) => (
          <PartnerCard key={partner.slug} partner={partner} />
        ))}
      </CardGrid>
    );
  };

  const renderBody = () => {
    if (isLoading) {
      return (
        <Listing>
          <CardGrid>
            {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
              <PartnerCardSkeleton key={index} />
            ))}
          </CardGrid>
        </Listing>
      );
    }
    if (partners.length === 0) {
      return (
        <EmptyState
          action={matchCta}
          body={i18n._(
            msg`Share your project in a few minutes. We pair you with a certified partner who fits.`,
          )}
          title={i18n._(msg`Let us match you`)}
        />
      );
    }

    return (
      <Listing>
        <FilterBar
          ariaLabel={i18n._(msg`Filter partners`)}
          facets={facets}
          onClearAll={clearAll}
          onToggle={toggle}
          resultCount={resultCount}
        />
        <Results>{renderResults()}</Results>
      </Listing>
    );
  };

  return (
    <SectionShell rhythm="section" scheme="light">
      <SectionStack>
        <Header id={PARTNER_DIRECTORY_ANCHOR_ID} tabIndex={-1}>
          <SectionIntro>
            <Eyebrow>{i18n._(msg`Directory`)}</Eyebrow>
            <Heading as="h2" size="lg" weight="light">
              {i18n._(msg`Browse the *certified partners*`)}
            </Heading>
            <Body muted size="md">
              {i18n._(
                msg`Read a profile and book a call with the partner yourself.`,
              )}
            </Body>
          </SectionIntro>
        </Header>
        {renderBody()}
      </SectionStack>
    </SectionShell>
  );
}
