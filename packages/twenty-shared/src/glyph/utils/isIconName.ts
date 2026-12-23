import { ICON_NAMES } from '@/glyph/constants/IconNames';

const ICON_NAME_SET: ReadonlySet<string> = new Set(ICON_NAMES);

export const isIconName = (value: string): boolean => ICON_NAME_SET.has(value);
