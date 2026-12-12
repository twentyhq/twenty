import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { t } from '@lingui/core/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const getFieldRemovalPageLayoutWidgetsWarning = ({
  pageLayoutWidgetsReadingField,
  arePageLayoutWidgetsLoaded,
}: {
  pageLayoutWidgetsReadingField: Pick<PageLayoutWidget, 'title'>[];
  arePageLayoutWidgetsLoaded: boolean;
}): string | undefined => {
  if (!arePageLayoutWidgetsLoaded) {
    return t`We couldn't check which widgets use this field. This may also hide them.`;
  }

  if (!isNonEmptyArray(pageLayoutWidgetsReadingField)) {
    return undefined;
  }

  const pageLayoutWidgetTitles = pageLayoutWidgetsReadingField
    .map(({ title }) => title)
    .join(', ');

  return pageLayoutWidgetsReadingField.length === 1
    ? t`This will also hide the widget ${pageLayoutWidgetTitles}, because its visibility rule uses this field.`
    : t`This will also hide these widgets, because their visibility rules use this field: ${pageLayoutWidgetTitles}.`;
};
