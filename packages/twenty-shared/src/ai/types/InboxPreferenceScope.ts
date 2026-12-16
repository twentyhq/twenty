import { type InboxPreferenceKey } from '@/ai/constants/inbox-preference-keys.const';
import { type InboxPreference } from '@/ai/types/InboxPreference';

export type InboxPreferenceScope = Partial<
  Record<InboxPreferenceKey, Partial<InboxPreference>>
>;
