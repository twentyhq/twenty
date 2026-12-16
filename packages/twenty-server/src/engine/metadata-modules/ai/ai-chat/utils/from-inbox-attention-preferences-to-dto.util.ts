import {
  INBOX_PREFERENCE_KEYS,
  type InboxAttentionPreferences,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type InboxAttentionPreferencesDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-attention-preferences.dto';

export const fromInboxAttentionPreferencesToDTO = ({
  member = {},
}: InboxAttentionPreferences): InboxAttentionPreferencesDTO => ({
  member: INBOX_PREFERENCE_KEYS.flatMap((key) => {
    const preference = member[key];

    return isDefined(preference)
      ? [
          {
            key,
            badge: preference.badge ?? null,
            push: preference.push ?? null,
          },
        ]
      : [];
  }),
});
