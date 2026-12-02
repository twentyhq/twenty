import omit from 'lodash.omit';
import {
  getRecordTableWidgetIsUIEditable,
  isDefined,
} from 'twenty-shared/utils';

import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type PageLayoutWidgetDetails } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-details.type';
import { toWidgetViewResult } from 'src/engine/metadata-modules/page-layout/tools/utils/to-widget-view-result.util';
import { findFieldMetadataNameById } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-field-metadata-name-by-id.util';

const getIsUIEditable = ({
  widget,
  pageLayout,
}: Pick<PageLayoutWidgetDetails, 'widget' | 'pageLayout'>): boolean | null => {
  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      widget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    return widget.configuration.isUIEditable ?? true;
  }

  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      widget,
      WidgetConfigurationType.RECORD_TABLE,
    )
  ) {
    return getRecordTableWidgetIsUIEditable(
      widget.configuration,
      pageLayout.type,
    );
  }

  return null;
};

export const toPageLayoutWidgetResult = ({
  widget,
  pageLayout,
  layout,
  visibility,
  flatFieldMetadataMaps,
  view,
  viewUnavailableReason,
}: PageLayoutWidgetDetails) => {
  const fieldConfiguration = isFlatPageLayoutWidgetConfigurationOfType(
    widget,
    WidgetConfigurationType.FIELD,
  )
    ? widget.configuration
    : undefined;

  return {
    widget: {
      id: widget.id,
      title: widget.title,
      type: widget.type,
      pageLayoutId: pageLayout.id,
      pageLayoutType: pageLayout.type,
      pageLayoutTabId: widget.pageLayoutTabId,
      position: widget.position,
      pageObjectName: pageLayout.objectName ?? null,
      layout,
      fieldName: findFieldMetadataNameById({
        fieldMetadataId: fieldConfiguration?.fieldMetadataId,
        flatFieldMetadataMaps,
      }),
      nestedRelationFieldName: findFieldMetadataNameById({
        fieldMetadataId: fieldConfiguration?.nestedRelationFieldMetadataId,
        flatFieldMetadataMaps,
      }),
      isUIEditable: getIsUIEditable({ widget, pageLayout }),
      visibility,
      configuration: omit(widget.configuration, 'viewId'),
    },
    view: isDefined(view)
      ? toWidgetViewResult({ view, flatFieldMetadataMaps })
      : null,
    viewUnavailableReason,
  };
};

export type PageLayoutWidgetResult = ReturnType<
  typeof toPageLayoutWidgetResult
>;
