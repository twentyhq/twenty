export const APPLICATION_CATEGORIES = [
  'Talk to Twenty',
  'Messaging channels',
  'Calls & meetings',
  'Data & enrichment',
  'Productivity',
  'Customer insights',
  'Other',
] as const;

export type ApplicationCategory = (typeof APPLICATION_CATEGORIES)[number];

export const MAX_APPLICATION_CATEGORIES = 2;

export const isKnownApplicationCategory = (
  category: unknown,
): category is ApplicationCategory =>
  APPLICATION_CATEGORIES.some(
    (applicationCategory) => applicationCategory === category,
  );
