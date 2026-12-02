import { PageLayoutType } from 'twenty-shared/types';
import { isNonEmptyString } from '@sniptt/guards';
import { getViewLayoutFromViewType, isDefined } from 'twenty-shared/utils';

import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import {
  type PageLayoutWidgetViewToolContext,
  type WidgetViewState,
} from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { computeWidgetViewState } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-state.util';
import { getFieldWidgetDisplayModeOptions } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-widget-display-mode-options.util';
import { isRestorableFieldWidgetView } from 'src/engine/metadata-modules/page-layout/tools/utils/is-restorable-field-widget-view.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const buildNoEmbeddedViewReason = ({
  flatWidget,
  pageLayout,
}: Pick<PageLayoutWidgetViewToolContext, 'flatWidget' | 'pageLayout'>) => {
  if (pageLayout.type !== PageLayoutType.RECORD_PAGE) {
    return `Widget "${flatWidget.title}" has no embedded view yet, so a tool cannot set its layout. Ask the user to open the widget in Edit Layout and pick its data source once; update_page_layout_widget_view can change it afterwards.`;
  }

  const recordLabel = isDefined(pageLayout.flatObjectMetadata)
    ? `a ${pageLayout.flatObjectMetadata.labelSingular} record`
    : 'a record';

  return `Widget "${flatWidget.title}" has no embedded view yet, so a tool cannot set its layout. Ask the user to open Edit Layout on ${recordLabel}, select the widget and pick Layout > Table (or Kanban, List, Calendar) once; update_page_layout_widget_view can change it afterwards.`;
};

const buildPrivateViewReason = (
  flatWidget: Pick<FlatPageLayoutWidget, 'title'>,
) => `The view behind widget "${flatWidget.title}" is private to another user.`;

const buildMissingViewReason = (
  flatWidget: Pick<FlatPageLayoutWidget, 'title'>,
) =>
  `The view behind widget "${flatWidget.title}" no longer exists or is inactive, so update_page_layout_widget_view cannot change it.`;

const buildRegularViewReason = ({
  flatWidget,
  flatView,
}: {
  flatWidget: Pick<FlatPageLayoutWidget, 'title'>;
  flatView: Pick<FlatView, 'id' | 'name' | 'type'>;
}) => {
  return `Widget "${flatWidget.title}" uses view "${flatView.name}" (id ${flatView.id}), a regular ${getViewLayoutFromViewType(flatView.type)} view that also appears in its object's view list, not a widget view. update_page_layout_widget_view only edits widget views; edit this one with upsert_complete_view {"id":"${flatView.id}"}, checking get_views first if other widgets or users may rely on it.`;
};

const buildUnavailableWidgetViewReason = ({
  flatWidget,
  widgetViewState,
}: {
  flatWidget: Pick<FlatPageLayoutWidget, 'title'>;
  widgetViewState: Exclude<WidgetViewState, { status: 'VISIBLE' }>;
}): string => {
  switch (widgetViewState.status) {
    case 'PRIVATE':
      return buildPrivateViewReason(flatWidget);
    case 'NOT_WIDGET_VIEW':
      return buildRegularViewReason({
        flatWidget,
        flatView: widgetViewState.flatView,
      });
    case 'MISSING':
      return buildMissingViewReason(flatWidget);
  }
};

const buildFieldWidgetReason = (
  context: Pick<
    PageLayoutWidgetViewToolContext,
    'flatWidget' | 'flatEntityMaps' | 'pageLayout'
  >,
): string => {
  const { flatWidget, flatEntityMaps } = context;

  if (
    !isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    return buildNoEmbeddedViewReason(context);
  }

  const { fieldDisplayMode, viewId } = flatWidget.configuration;
  const storedViewId = isNonEmptyString(viewId) ? viewId : undefined;

  const fieldWidgetDisplayModeOptions = getFieldWidgetDisplayModeOptions({
    fieldMetadataId: flatWidget.configuration.fieldMetadataId,
    flatFieldMetadataMaps: flatEntityMaps.flatFieldMetadataMaps,
  });

  if (!isDefined(fieldWidgetDisplayModeOptions)) {
    return `The field shown by widget "${flatWidget.title}" no longer exists.`;
  }

  const { flatFieldMetadata, availableDisplayModes } =
    fieldWidgetDisplayModeOptions;

  if (
    !isDefined(flatWidget.configuration.nestedRelationFieldMetadataId) &&
    !availableDisplayModes.includes(FieldDisplayMode.TABLE)
  ) {
    return `Widget "${flatWidget.title}" shows field "${flatFieldMetadata.name}" (${flatFieldMetadata.type}), which can only be displayed as ${availableDisplayModes.join(', ')}; it has no view settings.`;
  }

  const storedWidgetViewState = isDefined(storedViewId)
    ? computeWidgetViewState({ viewId: storedViewId, flatEntityMaps })
    : undefined;

  if (
    isDefined(storedWidgetViewState) &&
    storedWidgetViewState.status !== 'VISIBLE'
  ) {
    return buildUnavailableWidgetViewReason({
      flatWidget,
      widgetViewState: storedWidgetViewState,
    });
  }

  if (
    !isRestorableFieldWidgetView({
      storedWidgetViewState,
      relationFlatFieldMetadata: flatFieldMetadata,
      flatViewFilterMaps: flatEntityMaps.flatViewFilterMaps,
    })
  ) {
    return buildNoEmbeddedViewReason(context);
  }

  return `Widget "${flatWidget.title}" is shown as ${fieldDisplayMode}. Ask the user to switch it back to Layout > Table in Edit Layout to show its embedded view.`;
};

export const getWidgetViewUnavailableReason = (
  context: PageLayoutWidgetViewToolContext,
): string => {
  const { flatWidget, widgetViewState } = context;

  if (isDefined(widgetViewState)) {
    return widgetViewState.status === 'VISIBLE'
      ? buildNoEmbeddedViewReason(context)
      : buildUnavailableWidgetViewReason({ flatWidget, widgetViewState });
  }

  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    ) ||
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.RECORD_TABLE,
    )
  ) {
    return buildFieldWidgetReason(context);
  }

  return `Widget "${flatWidget.title}" is a ${flatWidget.type} widget. Only Related Records widgets (type FIELD in a Table, Kanban, List or Calendar layout) and record table widgets have view settings.`;
};
