import { getCommunityStats } from '@/platform/community';
import {
  getRouteI18n,
  type LocaleRouteParams,
} from '@/platform/i18n/get-route-i18n';
import { buildRouteMetadata } from '@/platform/seo';
import { PricingStateProvider } from '@/pricing-state';
import { Faq } from '@/sections/faq';
import { FAQ_QUESTIONS } from '@/sections/faq/faq.data';
import { Menu } from '@/sections/menu';
import { PricingEngagementBand } from '@/sections/pricing-engagement-band';
import { PlanTable } from '@/sections/pricing-plan-table';
import { PricingPlans } from '@/sections/pricing-plans';
import { PricingSalesfarce } from '@/sections/pricing-salesfarce';

export const generateMetadata = buildRouteMetadata('pricing');

export default async function PricingPage({
  params,
}: {
  params: Promise<LocaleRouteParams>;
}) {
  const [, communityStats] = await Promise.all([
    getRouteI18n(params),
    getCommunityStats(),
  ]);

  return (
    <>
      <Menu communityStats={communityStats} scheme="muted" />
      <main>
        <PricingStateProvider>
          <PricingPlans />
          <PricingEngagementBand />
          <PlanTable />
        </PricingStateProvider>
        <PricingSalesfarce />
        <Faq questions={FAQ_QUESTIONS.pricing} />
      </main>
    </>
  );
}
