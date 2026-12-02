import { isNonEmptyString } from '@sniptt/guards';
import { ViewType } from 'twenty-shared/types';
import { getRecordTableWidgetLayout } from 'twenty-shared/utils';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

export const getPageLayoutWidgetLayout = (
  configuration: FlatPageLayoutWidget['configuration'],
  viewType: ViewType | undefined,
): string | null => {
  if (configuration.configurationType === WidgetConfigurationType.FIELD) {
    const { fieldDisplayMode, viewId } = configuration;
    if (
      fieldDisplayMode !== FieldDisplayMode.TABLE ||
      !isNonEmptyString(viewId)
    ) {
      return fieldDisplayMode === FieldDisplayMode.VIEW ||
        fieldDisplayMode === FieldDisplayMode.TABLE
        ? FieldDisplayMode.FIELD
        : fieldDisplayMode;
    }
  } else if (
    configuration.configurationType !== WidgetConfigurationType.RECORD_TABLE
  ) {
    return null;
  }

  return getRecordTableWidgetLayout(viewType);
};
