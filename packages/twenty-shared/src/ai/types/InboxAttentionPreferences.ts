import { type InboxPreferenceScope } from '@/ai/types/InboxPreferenceScope';

export type InboxAttentionPreferences = {
  member?: InboxPreferenceScope;
  channels?: Partial<Record<string, InboxPreferenceScope>>;
};
