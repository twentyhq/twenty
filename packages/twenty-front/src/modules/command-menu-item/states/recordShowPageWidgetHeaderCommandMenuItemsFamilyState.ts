import { type WidgetCommandMenuItem } from '@/command-menu-item/types/WidgetCommandMenuItem';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const recordShowPageWidgetHeaderCommandMenuItemsFamilyState =
  createAtomFamilyState<WidgetCommandMenuItem[], string>({
    key: 'record-show-page/widgetHeaderCommandMenuItemsFamilyState',
    defaultValue: [],
  });
