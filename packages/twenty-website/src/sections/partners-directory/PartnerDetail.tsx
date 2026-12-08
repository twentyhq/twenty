import { msg } from '@lingui/core/macro';
import { styled } from '@linaria/react';
import {
  type Icon,
  IconBrandGithub,
  IconBrandLinkedin,
  IconBrandX,
  IconClock,
  IconLanguage,
  IconReceipt,
  IconWorld,
  IconWorldWww,
  ArrowUpRight,
} from '@/icons';
import { type ReactNode } from 'react';
import {
  isDefined,
  isNonEmptyArray,
  isNonEmptyString,
} from 'twenty-shared/utils';

import { AppStory } from '@/apps-marketplace/AppStory';
import { collectPartnerLinkUrls } from '@/partners-marketplace/collect-partner-link-urls';
import { collectPartnerLinks } from '@/partners-marketplace/collect-partner-links';
import { formatUsdRate } from '@/partners-marketplace/format-usd-rate';
import { isSafeHttpUrl } from '@/partners-marketplace/is-safe-http-url';
import { MARKETPLACE_COPY } from '@/partners-marketplace/marketplace-copy';
import { type MarketplacePartner } from '@/partners-marketplace/marketplace-partner';
import { type ServedGeo } from '@/partners-marketplace/served-geos';
import { PARTNER_SCOPE_LABELS } from '@/partners-marketplace/partner-scope-labels';
import { SERVED_GEO_LABELS } from '@/partners-marketplace/served-geo-labels';
import { SPOKEN_LANGUAGE_LABELS } from '@/partners-marketplace/spoken-language-labels';
import { titleCaseFallback } from '@/partners-marketplace/title-case-fallback';
import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import {
  color,
  HERO_COMPOSITION,
  type PaletteToken,
  radius,
  spacing,
} from '@/tokens';
import {
  BackLink,
  Body,
  DETAIL_MARK_SIZE_PX,
  DetailPageLayout,
  DetailSideGroup,
  DetailSideLink,
  FactRow,
  Button,
  Heading,
  Signoff,
} from '@/ui';

import { PartnerMark } from './PartnerMark';
import { partnerBaseRegion } from './partner-base-region';
import { PartnersGlobe } from './PartnersGlobe';
import { resolvePartnerCoordinates } from './resolve-partner-coordinates';

const REGION_ACCENT: Record<ServedGeo, PaletteToken> = {
  AFRICA: 'yellow',
  APAC: 'pink',
  EUROPE: 'blue',
  LATAM: 'yellow',
  MENA: 'green',
  US: 'pink',
};

const MapFill = styled.div`
  background-color: ${color('black')};
  inset: 0;
  overflow: hidden;
  position: absolute;
`;

const MarkRing = styled.div`
  border-radius: ${radius(2)};
  box-shadow: 0 0 0 ${spacing(1)} ${color('white')};
  display: flex;
`;

const Part = styled.div`
  max-width: ${HERO_COMPOSITION.bodyMeasurePx}px;

  & > * + * {
    margin-top: ${spacing(3)};
  }
`;

const Rows = styled.ul`
  list-style: none;
  padding: 0;

  & > li + li {
    margin-top: ${spacing(4)};
  }

  &[data-dense] > li + li {
    margin-top: ${spacing(2)};
  }
`;

type IsOnDomainArgs = {
  host: string;
  domain: string;
};

const isOnDomain = ({ host, domain }: IsOnDomainArgs): boolean =>
  host === domain || host.endsWith(`.${domain}`);

const linkIcon = (href: string): Icon => {
  const host = new URL(href).hostname;
  if (isOnDomain({ host, domain: 'linkedin.com' })) {
    return IconBrandLinkedin;
  }
  if (isOnDomain({ host, domain: 'github.com' })) {
    return IconBrandGithub;
  }
  if (
    isOnDomain({ host, domain: 'x.com' }) ||
    isOnDomain({ host, domain: 'twitter.com' })
  ) {
    return IconBrandX;
  }
  return IconWorldWww;
};

type PartnerDetailProps = {
  matchCta: ReactNode;
  related: ReactNode;
  partner: MarketplacePartner;
};

export function PartnerDetail({
  matchCta,
  related,
  partner,
}: PartnerDetailProps) {
  const i18n = getServerI18n();
  const baseRegion = partnerBaseRegion(partner);
  const coordinates = resolvePartnerCoordinates({
    city: partner.city ?? '',
    country: partner.country ?? '',
  });
  const place = [
    partner.city,
    isNonEmptyString(partner.country) ? titleCaseFallback(partner.country) : '',
  ]
    .filter(isNonEmptyString)
    .join(', ');
  const regions = partner.region
    .map((served) => i18n._(SERVED_GEO_LABELS[served]))
    .join(', ');
  const languages = partner.languagesSpoken
    .map((language) =>
      language in SPOKEN_LANGUAGE_LABELS
        ? i18n._(SPOKEN_LANGUAGE_LABELS[language])
        : titleCaseFallback(language),
    )
    .join(', ');
  const hourly = formatUsdRate(partner.hourlyRateUsd);
  const minimum = formatUsdRate(partner.projectBudgetMinUsd);
  const links = isNonEmptyArray(partner.linkUrls)
    ? collectPartnerLinkUrls(partner.linkUrls)
    : collectPartnerLinks(partner.links);
  const scopes = partner.partnerScope.map((scope) =>
    scope in PARTNER_SCOPE_LABELS
      ? i18n._(PARTNER_SCOPE_LABELS[scope])
      : titleCaseFallback(scope),
  );
  const hasCall = isSafeHttpUrl(partner.calendarLink);
  const primary = hasCall ? (
    <Button
      href={partner.calendarLink}
      label={i18n._(msg`Book intro call`)}
      variant="filled"
    />
  ) : (
    matchCta
  );

  return (
    <>
      <DetailPageLayout
        action={primary}
        background={
          <MapFill>
            <PartnersGlobe
              accent={REGION_ACCENT[baseRegion]}
              facing={coordinates ?? undefined}
              partners={[partner]}
            />
          </MapFill>
        }
        bandScheme="dark"
        footer={related}
        heading={
          <>
            <BackLink href="/partners">{i18n._(msg`All partners`)}</BackLink>
            <Heading as="h1" size="md" weight="light" wrap="normal">
              {partner.name}
            </Heading>
            {place.length > 0 && (
              <Body muted size="sm">
                {place}
              </Body>
            )}
          </>
        }
        main={
          <>
            <AppStory markdown={partner.description} />
            {scopes.length > 0 && (
              <Part>
                <Heading as="h2" family="sans" size="xs" weight="medium">
                  {i18n._(MARKETPLACE_COPY.partnerScopeHeading)}
                </Heading>
                <Rows data-dense="">
                  {scopes.map((scope) => (
                    <li key={scope}>
                      <Body size="sm">{scope}</Body>
                    </li>
                  ))}
                </Rows>
              </Part>
            )}
            {partner.services.length > 0 && (
              <Part>
                <Heading as="h2" family="sans" size="xs" weight="medium">
                  {i18n._(msg`Services`)}
                </Heading>
                <Rows>
                  {partner.services.map((service) => (
                    <li key={service.title}>
                      <Body size="sm">{service.title}</Body>
                      <Body muted size="sm">
                        {service.description}
                      </Body>
                    </li>
                  ))}
                </Rows>
              </Part>
            )}
            {partner.portfolio.length > 0 && (
              <Part>
                <Heading as="h2" family="sans" size="xs" weight="medium">
                  {i18n._(msg`Case studies`)}
                </Heading>
                <Rows>
                  {partner.portfolio.map((caseStudy) => (
                    <li key={`${caseStudy.client}-${caseStudy.title}`}>
                      <Body muted size="xs">
                        {caseStudy.client}
                      </Body>
                      <Body size="sm">{caseStudy.title}</Body>
                    </li>
                  ))}
                </Rows>
              </Part>
            )}
          </>
        }
        mark={
          <MarkRing>
            <PartnerMark
              markUrl={partner.profilePictureUrl}
              name={partner.name}
              sizePx={DETAIL_MARK_SIZE_PX}
            />
          </MarkRing>
        }
        side={
          <>
            <DetailSideGroup>
              {regions.length > 0 && (
                <FactRow icon={IconWorld} label={i18n._(msg`Regions served`)}>
                  <Body size="sm">{regions}</Body>
                </FactRow>
              )}
              {languages.length > 0 && (
                <FactRow icon={IconLanguage} label={i18n._(msg`Languages`)}>
                  <Body size="sm">{languages}</Body>
                </FactRow>
              )}
            </DetailSideGroup>
            {(isDefined(hourly) ||
              (isDefined(minimum) && minimum !== '$0')) && (
              <DetailSideGroup>
                {isDefined(hourly) && (
                  <FactRow icon={IconClock} label={i18n._(msg`Hourly rate`)}>
                    <Body size="sm">{i18n._(msg`${hourly} an hour`)}</Body>
                  </FactRow>
                )}
                {isDefined(minimum) && minimum !== '$0' && (
                  <FactRow
                    icon={IconReceipt}
                    label={i18n._(msg`Project minimum`)}
                  >
                    <Body size="sm">
                      {i18n._(msg`Projects from ${minimum}`)}
                    </Body>
                  </FactRow>
                )}
              </DetailSideGroup>
            )}
            {links.length > 0 && (
              <DetailSideGroup aria-label={i18n._(msg`Reach out`)} role="group">
                {links.map((link) => (
                  <FactRow
                    icon={linkIcon(link.href)}
                    key={link.href}
                    label={link.label}
                  >
                    <DetailSideLink href={link.href}>
                      {link.label}
                      <ArrowUpRight />
                    </DetailSideLink>
                  </FactRow>
                ))}
              </DetailSideGroup>
            )}
          </>
        }
        sideLabel={i18n._(msg`Partner facts and contact`)}
      />

      <Signoff
        body={i18n._(
          msg`Tell us what you need and we'll match you with a certified Twenty partner.`,
        )}
        heading={i18n._(msg`Didn't find the *right partner*?`)}
        scheme="dark"
      >
        {matchCta}
      </Signoff>
    </>
  );
}
