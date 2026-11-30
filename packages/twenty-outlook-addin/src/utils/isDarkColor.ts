import { isDefined } from 'twenty-shared/utils';
const HEX_COLOR_PATTERN = /^#?([0-9a-f]{6})$/i;

export const isDarkColor = (color: string): boolean => {
  const match = HEX_COLOR_PATTERN.exec(color.trim());

  if (!isDefined(match)) {
    return false;
  }

  const value = parseInt(match[1], 16);
  const red = (value >> 16) & 0xff;
  const green = (value >> 8) & 0xff;
  const blue = value & 0xff;

  return 0.299 * red + 0.587 * green + 0.114 * blue < 128;
};
