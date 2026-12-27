import isEqual from 'lodash.isequal';
import { type PageLayoutWidgetManifest } from 'twenty-shared/application';
import {
  type ExpressionFieldDescriptor,
  PageLayoutTabLayoutMode,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fromConditionalAvailabilityNodeToExpression } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-node-to-expression.util';
import { getLegacyWidgetConditionalAvailability } from 'src/engine/core-modules/application/application-manifest/utils/get-legacy-widget-conditional-availability.util';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';

const getPositionProperties = ({
  position,
  isPositionImpliedByOrder,
}: {
  position: UniversalFlatPageLayoutWidget['position'];
  isPositionImpliedByOrder: boolean;
}): Pick<PageLayoutWidgetManifest, 'position' | 'heightBehavior'> => {
  if (!isDefined(position)) {
    return {};
  }

  if (
    !isPositionImpliedByOrder ||
    position.layoutMode !== PageLayoutTabLayoutMode.VERTICAL_LIST
  ) {
    return { position };
  }

  return isDefined(position.heightBehavior)
    ? { heightBehavior: position.heightBehavior }
    : {};
};

export const fromFlatPageLayoutWidgetToPageLayoutWidgetManifest = ({
  flatPageLayoutWidget,
  conditionalAvailabilityFields,
  isPositionImpliedByOrder = false,
}: {
  flatPageLayoutWidget: UniversalFlatPageLayoutWidget;
  conditionalAvailabilityFields?: ExpressionFieldDescriptor[];
  isPositionImpliedByOrder?: boolean;
}): PageLayoutWidgetManifest => {
  const { conditionalDisplay } = flatPageLayoutWidget;
  const conditionalAvailability = fromConditionalAvailabilityNodeToExpression({
    node: flatPageLayoutWidget.conditionalAvailability,
    fields: conditionalAvailabilityFields,
  });
  const shouldExportConditionalAvailability =
    isDefined(conditionalAvailability) &&
    !isEqual(
      flatPageLayoutWidget.conditionalAvailability,
      getLegacyWidgetConditionalAvailability(conditionalDisplay),
    );

  return {
    universalIdentifier: flatPageLayoutWidget.universalIdentifier,
    title: flatPageLayoutWidget.title,
    type: flatPageLayoutWidget.type,
    ...(isDefined(flatPageLayoutWidget.objectMetadataUniversalIdentifier)
      ? {
          objectUniversalIdentifier:
            flatPageLayoutWidget.objectMetadataUniversalIdentifier,
        }
      : {}),
    ...(isDefined(conditionalDisplay) ? { conditionalDisplay } : {}),
    ...(shouldExportConditionalAvailability ? { conditionalAvailability } : {}),
    ...getPositionProperties({
      position: flatPageLayoutWidget.position,
      isPositionImpliedByOrder,
    }),
    configuration: flatPageLayoutWidget.universalConfiguration,
  };
};
