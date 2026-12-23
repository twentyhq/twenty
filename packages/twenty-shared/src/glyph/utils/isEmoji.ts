import { EMOJIS } from '@/glyph/constants/Emojis';

const EMOJI_SET: ReadonlySet<string> = new Set(EMOJIS);

export const isEmoji = (value: string): boolean => EMOJI_SET.has(value);
