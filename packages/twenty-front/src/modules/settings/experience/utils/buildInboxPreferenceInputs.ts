import {
  INBOX_PREFERENCE_KEYS,
  type InboxPreferenceScope,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import {
  InboxAttentionLevel,
  InboxPreferenceKey,
  type InboxPreferenceInput,
} from '~/generated-metadata/graphql';

export const buildInboxPreferenceInputs = (
  memberPreferences: InboxPreferenceScope,
): InboxPreferenceInput[] =>
  INBOX_PREFERENCE_KEYS.flatMap((key) => {
    const preference = memberPreferences[key];

    if (!isDefined(preference)) {
      return [];
    }

    return [
      {
        key: InboxPreferenceKey[key],
        badge: isDefined(preference.badge)
          ? InboxAttentionLevel[preference.badge]
          : null,
        push: preference.push ?? null,
      },
    ];
  });
