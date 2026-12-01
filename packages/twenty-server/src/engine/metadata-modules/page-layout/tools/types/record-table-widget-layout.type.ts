import { type RECORD_TABLE_WIDGET_LAYOUTS } from 'src/engine/metadata-modules/page-layout/tools/constants/record-table-widget-layouts.constant';

export type RecordTableWidgetLayout =
  (typeof RECORD_TABLE_WIDGET_LAYOUTS)[number];
