import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type PageLayoutWidgetViewReference } from 'src/engine/metadata-modules/page-layout-access/types/page-layout-widget-view-reference.type';

export const getWidgetViewReferences = (
  widgets: { id?: string; configuration?: object | null }[],
): PageLayoutWidgetViewReference[] =>
  widgets.flatMap(({ id, configuration }) =>
    isDefined(configuration) &&
    'viewId' in configuration &&
    isNonEmptyString(configuration.viewId)
      ? [{ widgetId: id, viewId: configuration.viewId }]
      : [],
  );
