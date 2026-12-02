import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type PageLayoutWidgetDetails } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-details.type';
import { buildWidgetViewOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-widget-view-output.util';
import { findFieldName } from 'src/engine/metadata-modules/page-layout/tools/utils/find-field-name.util';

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
    return (
      widget.configuration.isUIEditable ??
      pageLayout.type === PageLayoutType.RECORD_PAGE
    );
  }

  return null;
};

const omitViewId = (configuration: object): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(configuration).filter(([key]) => key !== 'viewId'),
  );

const buildWidgetOutput = ({
  widget,
  pageLayout,
  layout,
  visibility,
  flatFieldMetadataMaps,
}: PageLayoutWidgetDetails) => {
  const fieldConfiguration = isFlatPageLayoutWidgetConfigurationOfType(
    widget,
    WidgetConfigurationType.FIELD,
  )
    ? widget.configuration
    : undefined;

  return {
    id: widget.id,
    title: widget.title,
    type: widget.type,
    pageLayoutId: pageLayout.id,
    pageLayoutType: pageLayout.type,
    pageLayoutTabId: widget.pageLayoutTabId,
    position: widget.position,
    pageObjectName: pageLayout.objectName ?? null,
    layout,
    fieldName: findFieldName({
      fieldMetadataId: fieldConfiguration?.fieldMetadataId,
      flatFieldMetadataMaps,
    }),
    nestedRelationFieldName: findFieldName({
      fieldMetadataId: fieldConfiguration?.nestedRelationFieldMetadataId,
      flatFieldMetadataMaps,
    }),
    isUIEditable: getIsUIEditable({ widget, pageLayout }),
    visibility,
    configuration: omitViewId(widget.configuration),
  };
};

export const buildPageLayoutWidgetToolOutput = (
  details: PageLayoutWidgetDetails,
) => ({
  widget: buildWidgetOutput(details),
  view: isDefined(details.view)
    ? buildWidgetViewOutput({
        view: details.view,
        flatFieldMetadataMaps: details.flatFieldMetadataMaps,
      })
    : null,
  viewUnavailableReason: details.viewUnavailableReason,
});

export type PageLayoutWidgetToolOutput = ReturnType<
  typeof buildPageLayoutWidgetToolOutput
>;
