import { INBOX_MESSAGE_REACTION_EMOJI_MAX_LENGTH } from '@/ai/constants/inbox-message-reaction-emoji-max-length.const';

// Flags are regional indicator pairs and keycaps end with U+20E3, neither is
// Extended_Pictographic
const EMOJI_PATTERN =
  /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;
const WHITESPACE_PATTERN = /\s/u;

export const isValidInboxMessageReactionEmoji = (emoji: string): boolean =>
  emoji.length > 0 &&
  emoji.length <= INBOX_MESSAGE_REACTION_EMOJI_MAX_LENGTH &&
  EMOJI_PATTERN.test(emoji) &&
  !WHITESPACE_PATTERN.test(emoji);
