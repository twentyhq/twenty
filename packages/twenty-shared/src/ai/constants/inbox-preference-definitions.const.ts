import { type InboxPreferenceKey } from '@/ai/constants/inbox-preference-keys.const';
import { type InboxPreferenceDefinition } from '@/ai/types/InboxPreferenceDefinition';

export const INBOX_PREFERENCE_DEFINITIONS = {
  DIRECT_MESSAGE: {
    defaultPreference: { badge: 'RED', push: true },
    pushedOn: ['MESSAGE'],
    isAlwaysRealerted: true,
  },
  MENTION: {
    defaultPreference: { badge: 'RED', push: true },
    pushedOn: ['MENTION'],
    isAlwaysRealerted: true,
  },
  ASSIGNED_INPUT: {
    defaultPreference: { badge: 'RED', push: true },
    pushedOn: ['QUESTION'],
    isAlwaysRealerted: true,
  },
  ASSIGNED: {
    defaultPreference: { badge: 'RED', push: true },
    pushedOn: ['ASSIGNMENT', 'MESSAGE'],
    isAlwaysRealerted: true,
  },
  FOLLOWED: {
    defaultPreference: { badge: 'GRAY', push: true },
    pushedOn: ['MESSAGE'],
    isAlwaysRealerted: false,
  },
} as const satisfies Record<InboxPreferenceKey, InboxPreferenceDefinition>;
