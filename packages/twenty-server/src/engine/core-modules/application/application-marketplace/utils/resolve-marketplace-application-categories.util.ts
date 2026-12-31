import {
  type ApplicationCategory,
  type ApplicationManifest,
  resolveApplicationCategories,
} from 'twenty-shared/application';

import { FIRST_PARTY_APPLICATION_CATEGORIES } from 'src/engine/core-modules/application/application-marketplace/constants/first-party-application-categories.constant';

export const resolveMarketplaceApplicationCategories = ({
  universalIdentifier,
  category,
  manifestApplication,
}: {
  universalIdentifier: string;
  category: string | null;
  manifestApplication:
    | Partial<Pick<ApplicationManifest, 'categories' | 'category'>>
    | undefined;
}): ApplicationCategory[] =>
  resolveApplicationCategories({
    categories:
      manifestApplication?.categories ??
      FIRST_PARTY_APPLICATION_CATEGORIES.get(universalIdentifier),
    category: category ?? manifestApplication?.category,
  });
