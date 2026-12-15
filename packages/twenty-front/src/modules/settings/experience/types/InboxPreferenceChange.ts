import {
  type InboxPreference,
  type InboxPreferenceKey,
} from 'twenty-shared/ai';

export type InboxPreferenceChange = {
  key: InboxPreferenceKey;
  change: Partial<InboxPreference>;
};
