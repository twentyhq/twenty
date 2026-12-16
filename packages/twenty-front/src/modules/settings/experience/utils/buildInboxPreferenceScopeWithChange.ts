import {
  INBOX_PREFERENCE_DEFINITIONS,
  type InboxPreference,
  type InboxPreferenceKey,
  type InboxPreferenceScope,
} from 'twenty-shared/ai';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';

export const buildInboxPreferenceScopeWithChange = ({
  scope,
  key,
  change,
}: {
  scope: InboxPreferenceScope;
  key: InboxPreferenceKey;
  change: Partial<InboxPreference>;
}): InboxPreferenceScope => {
  const { defaultPreference } = INBOX_PREFERENCE_DEFINITIONS[key];
  const badge = change.badge ?? scope[key]?.badge;
  const push = change.push ?? scope[key]?.push;
  const preference = {
    ...(isDefined(badge) && badge !== defaultPreference.badge && { badge }),
    ...(isDefined(push) && push !== defaultPreference.push && { push }),
  };
  const otherPreferences = Object.fromEntries(
    Object.entries(scope).filter(([otherKey]) => otherKey !== key),
  );

  return isEmptyObject(preference)
    ? otherPreferences
    : { ...otherPreferences, [key]: preference };
};
