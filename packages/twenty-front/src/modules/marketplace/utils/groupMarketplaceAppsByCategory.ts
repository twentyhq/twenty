import {
  APPLICATION_CATEGORIES,
  type ApplicationCategory,
  isKnownApplicationCategory,
} from 'twenty-shared/application';

export const groupMarketplaceAppsByCategory = <
  TMarketplaceApp extends { categories: string[] },
>(
  marketplaceApps: TMarketplaceApp[],
): { category: ApplicationCategory; marketplaceApps: TMarketplaceApp[] }[] =>
  APPLICATION_CATEGORIES.map((category) => ({
    category,
    marketplaceApps: marketplaceApps.filter(
      ({ categories }) =>
        categories.includes(category) ||
        (category === 'Other' && !categories.some(isKnownApplicationCategory)),
    ),
  })).filter((group) => group.marketplaceApps.length > 0);
