import { INBOX_PREFERENCE_KEY } from '@/ai/constants/inbox-preference-key.const';

export const INBOX_PREFERENCE_KEYS = Object.values(INBOX_PREFERENCE_KEY);

export type InboxPreferenceKey = (typeof INBOX_PREFERENCE_KEYS)[number];
