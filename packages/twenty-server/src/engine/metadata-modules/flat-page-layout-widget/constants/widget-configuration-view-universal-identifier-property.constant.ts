import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

type WidgetUniversalConfigurationProperty<
  TConfigurationType extends WidgetConfigurationType,
> = keyof Extract<
  FlatPageLayoutWidget['universalConfiguration'],
  { configurationType: TConfigurationType }
>;

export const WIDGET_CONFIGURATION_VIEW_UNIVERSAL_IDENTIFIER_PROPERTY = {
  [WidgetConfigurationType.AGGREGATE_CHART]: null,
  [WidgetConfigurationType.PIE_CHART]: null,
  [WidgetConfigurationType.BAR_CHART]: null,
  [WidgetConfigurationType.LINE_CHART]: null,
  [WidgetConfigurationType.IFRAME]: null,
  [WidgetConfigurationType.STANDALONE_RICH_TEXT]: null,
  [WidgetConfigurationType.VIEW]: null,
  [WidgetConfigurationType.FIELD]: 'viewId',
  [WidgetConfigurationType.FIELDS]: 'viewUniversalIdentifier',
  [WidgetConfigurationType.TIMELINE]: null,
  [WidgetConfigurationType.TASKS]: null,
  [WidgetConfigurationType.NOTES]: null,
  [WidgetConfigurationType.FILES]: null,
  [WidgetConfigurationType.EMAILS]: null,
  [WidgetConfigurationType.CALENDAR]: null,
  [WidgetConfigurationType.FIELD_RICH_TEXT]: null,
  [WidgetConfigurationType.WORKFLOW]: null,
  [WidgetConfigurationType.WORKFLOW_VERSION]: null,
  [WidgetConfigurationType.WORKFLOW_RUN]: null,
  [WidgetConfigurationType.FRONT_COMPONENT]: null,
  [WidgetConfigurationType.RECORD_TABLE]: 'viewUniversalIdentifier',
  [WidgetConfigurationType.EMAIL_THREAD]: null,
  [WidgetConfigurationType.CALL_RECORDING_SUMMARY]: null,
  [WidgetConfigurationType.CALL_RECORDING_TRANSCRIPT]: null,
  [WidgetConfigurationType.MESSAGE_CAMPAIGN_BODY]: null,
  [WidgetConfigurationType.MESSAGE_CAMPAIGN_DETAILS]: null,
  [WidgetConfigurationType.FORM_FIELD]: null,
  [WidgetConfigurationType.CHAT_THREADS]: null,
  [WidgetConfigurationType.CHAT]: null,
} as const satisfies {
  [
    TConfigurationType in WidgetConfigurationType
  ]: WidgetUniversalConfigurationProperty<TConfigurationType> | null;
};
