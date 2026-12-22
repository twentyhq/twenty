import { type View } from '@/views/types/View';
import { VIEW_DISPLAY_SETTING_KEYS } from '@/views/view-draft/constants/ViewDisplaySettingKeys';
import { type ViewDisplaySettings } from '@/views/view-draft/types/ViewDraft';

export const getChangedViewDisplaySettings = ({
  view,
  settings,
}: {
  view: Pick<View, keyof ViewDisplaySettings>;
  settings: Partial<ViewDisplaySettings>;
}): Partial<ViewDisplaySettings> =>
  Object.fromEntries(
    VIEW_DISPLAY_SETTING_KEYS.filter(
      (key) =>
        settings[key] !== undefined &&
        (settings[key] ?? null) !== (view[key] ?? null),
    ).map((key) => [key, settings[key]]),
  );
