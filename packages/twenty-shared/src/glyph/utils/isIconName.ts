import { ICON_NAMES } from '@/glyph/constants/IconNames';
import { type IconName } from '@/glyph/types/IconName';

const ICON_NAME_SET: ReadonlySet<string> = new Set(ICON_NAMES);

export const isIconName = (value: string): value is IconName =>
  ICON_NAME_SET.has(value);
