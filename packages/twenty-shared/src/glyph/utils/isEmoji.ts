import { normalizeEmoji } from '@/glyph/utils/normalizeEmoji';
import { isDefined } from '@/utils/validation/isDefined';

export const isEmoji = (value: string): boolean =>
  isDefined(normalizeEmoji(value));
