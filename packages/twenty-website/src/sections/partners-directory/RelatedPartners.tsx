import { msg } from '@lingui/core/macro';
import { styled } from '@linaria/react';

import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { SERVED_GEO_LABELS } from '@/partners-marketplace/served-geo-labels';
import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { mediaUp, spacing } from '@/tokens';
import { Heading } from '@/ui';

import { loadDirectoryPartners } from './load-directory-partners';
import { partnerBaseRegion } from './partner-base-region';
import { PartnerCard } from './PartnerCard';

const Block = styled.div`
  & > * + * {
    margin-top: ${spacing(4)};
  }
`;

const RelatedGrid = styled.div`
  display: grid;
  gap: ${spacing(3)};
  grid-template-columns: minmax(0, 1fr);

  ${mediaUp('sm')} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  ${mediaUp('md')} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`;

const RELATED_COUNT = 3;

type RelatedPartnersProps = {
  partner: MarketplacePartner;
};

export async function RelatedPartners({ partner }: RelatedPartnersProps) {
  const partners = await loadDirectoryPartners();
  const i18n = getServerI18n();
  const baseRegion = partnerBaseRegion(partner);
  const others = partners.filter(
    (candidate) => candidate.slug !== partner.slug,
  );
  // Same base region first, then whoever serves it.
  const related = [
    ...others.filter(
      (candidate) => partnerBaseRegion(candidate) === baseRegion,
    ),
    ...others.filter(
      (candidate) =>
        partnerBaseRegion(candidate) !== baseRegion &&
        candidate.region.includes(baseRegion),
    ),
  ].slice(0, RELATED_COUNT);

  if (related.length === 0) {
    return null;
  }

  return (
    <Block>
      <Heading as="h2" size="sm" weight="light">
        {i18n._(msg`More partners in ${i18n._(SERVED_GEO_LABELS[baseRegion])}`)}
      </Heading>
      <RelatedGrid>
        {related.map((candidate) => (
          <PartnerCard key={candidate.slug} partner={candidate} />
        ))}
      </RelatedGrid>
    </Block>
  );
}
