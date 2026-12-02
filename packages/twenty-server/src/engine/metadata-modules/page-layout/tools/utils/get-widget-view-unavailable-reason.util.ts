import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { PAGE_LAYOUT_WIDGET_LAYOUT_BY_FIELD_DISPLAY_MODE } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-widget-layout-by-field-display-mode.constant';
import { type PageLayoutWidgetViewToolContext } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { getFieldWidgetDisplayModeOptions } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-widget-display-mode-options.util';
import { getRecordTableWidgetLayoutFromViewType } from 'src/engine/metadata-modules/page-layout/tools/utils/get-record-table-widget-layout-from-view-type.util';
import { isRestorableFieldWidgetView } from 'src/engine/metadata-modules/page-layout/tools/utils/is-restorable-field-widget-view.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { RECORD_TABLE_WIDGET_VIEW_TYPES } from 'src/engine/metadata-modules/view/constants/record-table-widget-view-types.constant';
import { isViewVisibleToCaller } from 'src/engine/metadata-modules/view/utils/is-view-visible-to-caller.util';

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
  const layout =
    getRecordTableWidgetLayoutFromViewType(flatView.type) ?? flatView.type;

  return `Widget "${flatWidget.title}" uses view "${flatView.name}" (id ${flatView.id}), a regular ${layout} view that also appears in its object's view list, not a widget view. update_page_layout_widget_view only edits widget views; edit this one with upsert_complete_view {"id":"${flatView.id}"}, checking get_views first if other widgets or users may rely on it.`;
};

const getStoredFieldWidgetViewReason = ({
  flatWidget,
  storedViewId,
  flatEntityMaps,
}: {
  flatWidget: Pick<FlatPageLayoutWidget, 'title'>;
  storedViewId: string;
  flatEntityMaps: Pick<
    PageLayoutWidgetViewToolContext['flatEntityMaps'],
    'flatViewMaps'
  >;
}): string | undefined => {
  const storedFlatView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: storedViewId,
    flatEntityMaps: flatEntityMaps.flatViewMaps,
  });

  if (!isDefined(storedFlatView)) {
    return buildMissingViewReason(flatWidget);
  }

  const flatView = resolveEffectiveFlatEntity({
    metadataName: 'view',
    flatEntity: storedFlatView,
  });

  if (!flatView.isActive) {
    return buildMissingViewReason(flatWidget);
  }

  if (!isViewVisibleToCaller({ view: storedFlatView })) {
    return buildPrivateViewReason(flatWidget);
  }

  if (!RECORD_TABLE_WIDGET_VIEW_TYPES.includes(flatView.type)) {
    return buildRegularViewReason({ flatWidget, flatView });
  }

  return undefined;
};

const buildFieldWidgetReason = ({
  context,
  fieldDisplayMode,
  storedViewId,
}: {
  context: Pick<
    PageLayoutWidgetViewToolContext,
    'flatWidget' | 'flatEntityMaps' | 'pageLayout'
  >;
  fieldDisplayMode: FieldDisplayMode;
  storedViewId: string | undefined;
}): string => {
  const { flatWidget, flatEntityMaps } = context;

  if (
    !isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    return buildNoEmbeddedViewReason(context);
  }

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

  const storedViewReason = isDefined(storedViewId)
    ? getStoredFieldWidgetViewReason({
        flatWidget,
        storedViewId,
        flatEntityMaps,
      })
    : undefined;

  if (isDefined(storedViewReason)) {
    return storedViewReason;
  }

  if (
    !isRestorableFieldWidgetView({
      storedViewId,
      relationFlatFieldMetadata: flatFieldMetadata,
      flatEntityMaps,
    })
  ) {
    return buildNoEmbeddedViewReason(context);
  }

  return `Widget "${flatWidget.title}" is shown as ${PAGE_LAYOUT_WIDGET_LAYOUT_BY_FIELD_DISPLAY_MODE[fieldDisplayMode]}. Ask the user to switch it back to Layout > Table in Edit Layout to show its embedded view.`;
};

export const getWidgetViewUnavailableReason = (
  context: PageLayoutWidgetViewToolContext,
): string => {
  const { flatWidget, widgetViewIdResolution, widgetViewState } = context;

  switch (widgetViewIdResolution.status) {
    case 'NOT_VIEW_WIDGET':
      return `Widget "${flatWidget.title}" is a ${flatWidget.type} widget. Only Related Records widgets (type FIELD in a Table, Kanban, List or Calendar layout) and record table widgets have view settings.`;
    case 'INLINE_FIELD':
      return buildFieldWidgetReason({
        context,
        fieldDisplayMode: widgetViewIdResolution.fieldDisplayMode,
        storedViewId: widgetViewIdResolution.storedViewId,
      });
    case 'NO_VIEW':
      return buildFieldWidgetReason({
        context,
        fieldDisplayMode: FieldDisplayMode.TABLE,
        storedViewId: undefined,
      });
    case 'VIEW_BACKED':
      switch (widgetViewState?.status) {
        case 'PRIVATE':
          return buildPrivateViewReason(flatWidget);
        case 'NOT_WIDGET_VIEW':
          return buildRegularViewReason({
            flatWidget,
            flatView: widgetViewState.flatView,
          });
        case 'MISSING':
          return buildMissingViewReason(flatWidget);
        default:
          return buildNoEmbeddedViewReason(context);
      }
  }
};
