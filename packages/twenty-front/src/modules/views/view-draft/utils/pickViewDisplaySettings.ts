import { type View } from '@/views/types/View';
import { VIEW_DISPLAY_SETTING_KEYS } from '@/views/view-draft/constants/ViewDisplaySettingKeys';
import { type ViewDisplaySettings } from '@/views/view-draft/types/ViewDraft';

export const pickViewDisplaySettings = (
  view: Partial<Pick<View, keyof ViewDisplaySettings>>,
): Partial<ViewDisplaySettings> =>
  Object.fromEntries(
    VIEW_DISPLAY_SETTING_KEYS.filter((key) => view[key] !== undefined).map(
      (key) => [key, view[key]],
    ),
  );
