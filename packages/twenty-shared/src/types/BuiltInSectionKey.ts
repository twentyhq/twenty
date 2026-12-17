export const BUILT_IN_SECTION_KEYS = [
  'favorites',
  'aiChatInbox',
  'aiChatChannels',
  'aiChatDirectMessages',
  'aiChatRecents',
  'aiAgents',
] as const;

export type BuiltInSectionKey =
  | (typeof BUILT_IN_SECTION_KEYS)[number]
  | 'aiChatFavorites';
