import {
  type PageLayoutTabManifest,
  type PageLayoutWidgetManifest,
} from 'twenty-shared/application';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { fromConditionalAvailabilityNodeToExpression } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-node-to-expression.util';
import { type UniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-tab.type';

export const fromFlatPageLayoutTabToPageLayoutTabManifest = ({
  flatPageLayoutTab,
  conditionalAvailabilityFields,
  widgets = [],
}: {
  flatPageLayoutTab: UniversalFlatPageLayoutTab;
  conditionalAvailabilityFields?: ExpressionFieldDescriptor[];
  widgets?: PageLayoutWidgetManifest[];
}): PageLayoutTabManifest => {
  const conditionalAvailability = fromConditionalAvailabilityNodeToExpression({
    node: flatPageLayoutTab.conditionalAvailability,
    fields: conditionalAvailabilityFields,
  });

  return {
    universalIdentifier: flatPageLayoutTab.universalIdentifier,
    title: flatPageLayoutTab.title,
    position: flatPageLayoutTab.position,
    ...(isDefined(flatPageLayoutTab.icon)
      ? { icon: flatPageLayoutTab.icon }
      : {}),
    ...(isDefined(conditionalAvailability) ? { conditionalAvailability } : {}),
    layoutMode: flatPageLayoutTab.layoutMode,
    ...(isNonEmptyArray(widgets) ? { widgets } : {}),
  };
};
