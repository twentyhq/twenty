import {
  type ApplicationCategory,
  isKnownApplicationCategory,
  MAX_APPLICATION_CATEGORIES,
} from '@/application/applicationCategoryType';

// Values that published manifests still declare through the deprecated `category`
const CATEGORY_BY_LEGACY_CATEGORY = new Map<string, ApplicationCategory>([
  ['Communication', 'Messaging channels'],
  ['Product management', 'Productivity'],
  ['Sales', 'Productivity'],
  ['Enrichment', 'Data & enrichment'],
  ['Data', 'Data & enrichment'],
  ['Search', 'Data & enrichment'],
]);

export const resolveApplicationCategories = ({
  categories,
  category,
}: {
  categories?: unknown;
  category?: string | null;
}): ApplicationCategory[] => {
  const knownCategories = Array.isArray(categories)
    ? [...new Set(categories.filter(isKnownApplicationCategory))]
    : [];

  if (knownCategories.length > 0) {
    return knownCategories.slice(0, MAX_APPLICATION_CATEGORIES);
  }

  if (isKnownApplicationCategory(category)) {
    return [category];
  }

  return [CATEGORY_BY_LEGACY_CATEGORY.get(category ?? '') ?? 'Other'];
};
