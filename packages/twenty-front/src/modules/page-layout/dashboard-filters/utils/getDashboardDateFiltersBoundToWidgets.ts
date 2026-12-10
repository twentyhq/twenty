import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

export const getDashboardDateFiltersBoundToWidgets = <
  TFilter extends Pick<PageLayoutFilter, 'type' | 'position' | 'bindings'>,
>({
  filters,
  widgets,
}: {
  filters: TFilter[];
  widgets: Pick<PageLayoutWidget, 'id'>[];
}) => {
  const widgetIds = new Set(widgets.map(({ id }) => id));

  return filters
    .filter(
      ({ type, bindings }) =>
        type === PageLayoutFilterType.DATE &&
        bindings.some(({ pageLayoutWidgetId }) =>
          widgetIds.has(pageLayoutWidgetId),
        ),
    )
    .toSorted((first, second) => first.position - second.position);
};
