import { type InboxPreference } from '@/ai/types/InboxPreference';
import { type InboxPushEvent } from '@/ai/types/InboxPushEvent';

export type InboxPreferenceDefinition = {
  defaultPreference: InboxPreference;
  pushedOn: readonly InboxPushEvent[];
  isAlwaysRealerted: boolean;
};
