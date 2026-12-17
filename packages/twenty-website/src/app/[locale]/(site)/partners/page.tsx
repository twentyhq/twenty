import { msg } from '@lingui/core/macro';
import { type ReactNode, Suspense } from 'react';

import { ClientBriefModalRoot, GetMatchedButton } from '@/client-brief';
import { TalkToUsButton } from '@/contact-cal';
import { getCommunityStats } from '@/platform/community';
import {
  getRouteI18n,
  type LocaleRouteParams,
} from '@/platform/i18n/get-route-i18n';
import { resolveLocaleParam } from '@/platform/i18n/resolve-locale-param';
import {
  buildBreadcrumbListJsonLd,
  buildRouteMetadata,
  JsonLd,
} from '@/platform/seo';
import { PartnerFaq } from '@/sections/faq';
import { Menu } from '@/sections/menu';
import { BrowseDirectoryButton } from '@/sections/partner-hero/BrowseDirectoryButton';
import {
  loadDirectoryPartners,
  PartnersClosing,
  PartnersDirectory,
  PartnersHero,
  PartnersServices,
} from '@/sections/partners-directory';

export const generateMetadata = buildRouteMetadata('partners');

export const dynamic = 'force-dynamic';

type PartnersZoneProps = {
  actions: ReactNode;
};

async function PartnersHeroZone({ actions }: PartnersZoneProps) {
  const partners = await loadDirectoryPartners();

  return <PartnersHero actions={actions} partners={partners} />;
}

type PartnersDirectoryZoneProps = {
  matchCta: ReactNode;
};

async function PartnersDirectoryZone({ matchCta }: PartnersDirectoryZoneProps) {
  const partners = await loadDirectoryPartners();

  return <PartnersDirectory matchCta={matchCta} partners={partners} />;
}

export default async function PartnersPage({
  params,
}: {
  params: Promise<LocaleRouteParams>;
}) {
  const [, communityStats] = await Promise.all([
    getRouteI18n(params),
    getCommunityStats(),
  ]);
  const heroActions = (
    <>
      <BrowseDirectoryButton />
      <GetMatchedButton label={msg`Get matched`} variant="outlined" />
    </>
  );
  const matchCta = (
    <GetMatchedButton label={msg`Get matched`} variant="filled" />
  );
  const locale = resolveLocaleParam((await params).locale);

  return (
    <ClientBriefModalRoot>
      <JsonLd
        data={buildBreadcrumbListJsonLd(
          [
            { name: 'Home', path: '/' },
            { name: 'Partners', path: '/partners' },
          ],
          locale,
        )}
      />
      <Menu communityStats={communityStats} scheme="muted" />
      <main>
        <Suspense
          fallback={<PartnersHero actions={heroActions} partners={[]} />}
        >
          <PartnersHeroZone actions={heroActions} />
        </Suspense>
        <PartnersServices />
        <Suspense
          fallback={
            <PartnersDirectory isLoading matchCta={matchCta} partners={[]} />
          }
        >
          <PartnersDirectoryZone matchCta={matchCta} />
        </Suspense>
        <PartnersClosing
          action={<GetMatchedButton label={msg`Submit a brief`} />}
        />
        <PartnerFaq
          actions={
            <>
              <GetMatchedButton label={msg`Get matched`} />
              <TalkToUsButton label={msg`Talk to us`} variant="outlined" />
            </>
          }
        />
      </main>
    </ClientBriefModalRoot>
  );
}
