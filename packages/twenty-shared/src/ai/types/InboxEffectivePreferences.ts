import { type InboxPreferenceKey } from '@/ai/constants/inbox-preference-keys.const';
import { type InboxPreference } from '@/ai/types/InboxPreference';

export type InboxEffectivePreferences = Record<
  InboxPreferenceKey,
  InboxPreference
>;
