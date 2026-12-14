'use client';

import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';

import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { richTextExcerpt } from '@/partners-marketplace/rich-text-excerpt';
import {
  FONT_WEIGHT,
  fontFamily,
  semanticColor,
  spacing,
  typeRampDeclarations,
} from '@/tokens';
import { CoverCard } from '@/ui';

import { describePartner } from './describe-partner';
import { PartnerMark } from './PartnerMark';
import { RegionMapPoint } from './RegionMapPoint';

const Facts = styled.div`
  align-items: baseline;
  border-top: 1px solid ${semanticColor.line};
  display: flex;
  ${typeRampDeclarations('bodyXs')}
  font-family: ${fontFamily('sans')};
  gap: ${spacing(4)};
  justify-content: space-between;
  margin-top: auto;
  padding-top: ${spacing(4)};
`;

const Price = styled.span`
  color: ${semanticColor.ink};
  flex-shrink: 0;
  font-weight: ${FONT_WEIGHT.medium};
`;

const Languages = styled.span`
  color: ${semanticColor.inkMuted};
  min-width: 0;
  overflow: hidden;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

type PartnerCardProps = {
  partner: MarketplacePartner;
};

export function PartnerCard({ partner }: PartnerCardProps) {
  const { i18n } = useLingui();
  const { languageNames, languageValue, price } = describePartner({
    partner,
    i18n,
  });

  return (
    <CoverCard
      cover={<RegionMapPoint partner={partner} />}
      coverSize="md"
      coverTone="dark"
      description={richTextExcerpt(partner.description)}
      hasLogoRing
      href={`/partners/profile/${partner.slug}`}
      id={`partner-${partner.slug}`}
      logo={
        <PartnerMark
          markUrl={partner.profilePictureUrl}
          name={partner.name}
          sizePx={40}
        />
      }
      title={partner.name}
    >
      <Facts>
        <Price>{price ?? '–'}</Price>
        <Languages title={languageNames.join(', ')}>{languageValue}</Languages>
      </Facts>
    </CoverCard>
  );
}
