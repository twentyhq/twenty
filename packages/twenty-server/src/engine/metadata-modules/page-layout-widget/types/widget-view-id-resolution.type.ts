import { type FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';

export type WidgetViewIdResolution =
  | { status: 'VIEW_BACKED'; viewId: string }
  | { status: 'NOT_VIEW_WIDGET' }
  | {
      status: 'INLINE_FIELD';
      fieldDisplayMode: FieldDisplayMode;
      storedViewId: string | undefined;
    }
  | { status: 'NO_VIEW' };
