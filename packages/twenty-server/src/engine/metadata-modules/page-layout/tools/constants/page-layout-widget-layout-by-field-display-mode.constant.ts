import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { type PageLayoutWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-layout.type';

export const PAGE_LAYOUT_WIDGET_LAYOUT_BY_FIELD_DISPLAY_MODE: Record<
  FieldDisplayMode,
  PageLayoutWidgetLayout
> = {
  [FieldDisplayMode.FIELD]: 'FIELD',
  [FieldDisplayMode.VIEW]: 'FIELD',
  [FieldDisplayMode.CARD]: 'CARD',
  [FieldDisplayMode.EDITOR]: 'EDITOR',
  [FieldDisplayMode.TABLE]: 'TABLE',
};
