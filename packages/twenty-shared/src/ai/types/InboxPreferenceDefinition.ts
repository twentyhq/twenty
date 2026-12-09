import { type InboxPreference } from '@/ai/types/InboxPreference';
import { type InboxPushNews } from '@/ai/types/InboxPushNews';

export type InboxPreferenceDefinition = {
  defaultPreference: InboxPreference;
  pushedOn: readonly InboxPushNews[];
  isAlwaysRealerted: boolean;
};
