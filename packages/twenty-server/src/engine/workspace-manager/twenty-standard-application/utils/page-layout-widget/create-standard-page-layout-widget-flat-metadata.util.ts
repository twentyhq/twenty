import { parseConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';
import {
  PageLayoutType,
  type PageLayoutWidgetConditionalDisplay,
  type PageLayoutWidgetPosition,
  type WidgetType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import { STANDARD_PAGE_LAYOUTS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-page-layout.constant';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type StandardObjectMetadataRelatedEntityIds } from 'src/engine/workspace-manager/twenty-standard-application/utils/get-standard-object-metadata-related-entity-ids.util';
import { type StandardPageLayoutMetadataRelatedEntityIds } from 'src/engine/workspace-manager/twenty-standard-application/utils/get-standard-page-layout-metadata-related-entity-ids.util';
import {
  type StandardPageLayoutTabConfig,
  type StandardPageLayoutWidgetConfig,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/page-layout-config';

export type CreateStandardPageLayoutWidgetContext = {
  layoutName: string;
  tabTitle: string;
  widgetName: string;
  title: string;
  type: WidgetType;
  position: PageLayoutWidgetPosition | null;
  configuration: AllPageLayoutWidgetConfiguration;
  universalConfiguration: MetadataUniversalFlatEntity<'pageLayoutWidget'>['universalConfiguration'];
  objectMetadataId: string | null;
  conditionalDisplay: PageLayoutWidgetConditionalDisplay | null;
  conditionalAvailabilityExpression: string | null;
};

export type CreateStandardPageLayoutWidgetArgs = {
  now: string;
  workspaceId: string;
  twentyStandardApplicationId: string;
  standardObjectMetadataRelatedEntityIds: StandardObjectMetadataRelatedEntityIds;
  standardPageLayoutMetadataRelatedEntityIds: StandardPageLayoutMetadataRelatedEntityIds;
  context: CreateStandardPageLayoutWidgetContext;
};

export const createStandardPageLayoutWidgetFlatMetadata = ({
  context: {
    layoutName,
    tabTitle,
    widgetName,
    title,
    type,
    position,
    configuration,
    universalConfiguration,
    objectMetadataId,
    conditionalDisplay,
    conditionalAvailabilityExpression,
  },
  workspaceId,
  twentyStandardApplicationId,
  standardPageLayoutMetadataRelatedEntityIds,
  objectMetadataUniversalIdentifier,
  now,
}: CreateStandardPageLayoutWidgetArgs & {
  objectMetadataUniversalIdentifier: string | null;
}): FlatPageLayoutWidget => {
  const layoutIds = standardPageLayoutMetadataRelatedEntityIds[layoutName];
  const layout = STANDARD_PAGE_LAYOUTS[
    layoutName as keyof typeof STANDARD_PAGE_LAYOUTS
  ] as {
    type: PageLayoutType;
    tabs: Record<
      string,
      StandardPageLayoutTabConfig & {
        universalIdentifier: string;
      }
    >;
  };
  const tabDefinition = layout.tabs[tabTitle];
  const widgetDef: StandardPageLayoutWidgetConfig =
    tabDefinition.widgets[widgetName];

  if (!isDefined(widgetDef)) {
    throw new Error(
      `Invalid configuration ${layoutName} ${tabTitle} ${widgetName}`,
    );
  }

  const tabIds = layoutIds.tabs[tabTitle];
  const widgetIds = tabIds.widgets[widgetName];

  const conditionalAvailabilityParseResult =
    parseConditionalEvaluationExpression({
      expression: conditionalAvailabilityExpression,
      metadataName: 'pageLayoutWidget',
      // Built-in rules read no record field, so one naming a field fails here
      fields: [],
    });

  if (!conditionalAvailabilityParseResult.isValid) {
    throw new ApplicationException(
      `Invalid rule on built-in widget ${layoutName} ${tabTitle} ${widgetName}: ${conditionalAvailabilityParseResult.errorMessage}`,
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  return {
    id: widgetIds.id,
    universalIdentifier: widgetDef.universalIdentifier,
    applicationId: twentyStandardApplicationId,
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION.universalIdentifier,
    workspaceId,
    pageLayoutTabId: tabIds.id,
    pageLayoutTabUniversalIdentifier: tabDefinition.universalIdentifier,
    title,
    type,
    position,
    configuration,
    universalConfiguration,
    objectMetadataId,
    objectMetadataUniversalIdentifier,
    isActive: true,
    isSystemSideEffect: layout.type === PageLayoutType.RECORD_PAGE,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    // TODO(@neo773): the two legacy rule columns are still filled so the runtime can read them; stop one release after stored rules are copied to trees
    conditionalDisplay: conditionalDisplay ?? null,
    conditionalAvailabilityExpression:
      conditionalAvailabilityExpression ?? null,
    conditionalAvailability: conditionalAvailabilityParseResult.node,
    overrides: null,
    universalOverrides: null,
  };
};
