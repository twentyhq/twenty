import { INBOX_PREFERENCE_KEYS } from '@/ai/constants/inbox-preference-keys.const';
import { getInboxPreferenceScopeSchema } from '@/ai/schemas/get-inbox-preference-scope-schema';
import { type InboxAttentionPreferences } from '@/ai/types/InboxAttentionPreferences';
import { type InboxPreferenceScope } from '@/ai/types/InboxPreferenceScope';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';

const parseInboxPreferenceScope = (
  value: unknown,
): InboxPreferenceScope | undefined => {
  if (!isPlainObject(value)) {
    return undefined;
  }

  const { badge, push } = getInboxPreferenceScopeSchema().valueType.shape;

  return Object.fromEntries(
    INBOX_PREFERENCE_KEYS.flatMap((key) => {
      const preference = value[key];

      if (!isPlainObject(preference)) {
        return [];
      }

      const parsedBadge = badge.safeParse(preference.badge).data;
      const parsedPush = push.safeParse(preference.push).data;

      if (!isDefined(parsedBadge) && !isDefined(parsedPush)) {
        return [];
      }

      return [
        [
          key,
          {
            ...(isDefined(parsedBadge) && { badge: parsedBadge }),
            ...(isDefined(parsedPush) && { push: parsedPush }),
          },
        ],
      ];
    }),
  );
};

export const parseInboxAttentionPreferences = (
  value: unknown,
): InboxAttentionPreferences | undefined => {
  if (!isPlainObject(value)) {
    return undefined;
  }

  const member = parseInboxPreferenceScope(value.member);

  return isDefined(member) ? { member } : {};
};
