export const formatViewSummary = ({
  objectLabelPlural,
  totalCount,
  locale,
}: {
  objectLabelPlural: string;
  totalCount: number;
  locale: string | undefined;
}): string =>
  `${objectLabelPlural} · ${new Intl.NumberFormat(locale, { notation: 'compact' }).format(totalCount)}`;
