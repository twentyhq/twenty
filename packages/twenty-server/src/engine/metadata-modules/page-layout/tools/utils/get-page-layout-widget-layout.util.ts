import { isNonEmptyString } from '@sniptt/guards';
import { ViewType } from 'twenty-shared/types';
import { getRecordTableWidgetLayout } from 'twenty-shared/utils';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

export const getPageLayoutWidgetLayout = ({
  configuration,
  viewType,
}: {
  configuration: FlatPageLayoutWidget['configuration'];
  viewType: ViewType | undefined;
}): string | null => {
  if (
    configuration.configurationType === WidgetConfigurationType.RECORD_TABLE
  ) {
    return getRecordTableWidgetLayout(viewType);
  }
  if (configuration.configurationType !== WidgetConfigurationType.FIELD) {
    return null;
  }

  const { fieldDisplayMode, viewId } = configuration;
  if (fieldDisplayMode === FieldDisplayMode.TABLE && isNonEmptyString(viewId)) {
    return getRecordTableWidgetLayout(viewType);
  }
  if (
    fieldDisplayMode === FieldDisplayMode.TABLE ||
    fieldDisplayMode === FieldDisplayMode.VIEW
  ) {
    return FieldDisplayMode.FIELD;
  }
  return fieldDisplayMode;
};
