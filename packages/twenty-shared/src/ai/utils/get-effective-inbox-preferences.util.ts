import { INBOX_PREFERENCE_DEFINITIONS } from '@/ai/constants/inbox-preference-definitions.const';
import { type InboxPreferenceKey } from '@/ai/constants/inbox-preference-keys.const';
import { type InboxAttentionPreferences } from '@/ai/types/InboxAttentionPreferences';
import { type InboxEffectivePreferences } from '@/ai/types/InboxEffectivePreferences';
import { type InboxPreference } from '@/ai/types/InboxPreference';
import { isDefined } from '@/utils/validation/isDefined';

export const getEffectiveInboxPreferences = ({
  preferences,
  channelId,
}: {
  preferences: InboxAttentionPreferences;
  channelId: string | null;
}): InboxEffectivePreferences => {
  const channelScope = isDefined(channelId)
    ? preferences.channels?.[channelId]
    : undefined;

  const getEffectiveInboxPreference = (
    key: InboxPreferenceKey,
  ): InboxPreference => {
    const { defaultPreference } = INBOX_PREFERENCE_DEFINITIONS[key];
    const memberOverride = preferences.member?.[key];
    const channelOverride = channelScope?.[key];

    return {
      badge:
        channelOverride?.badge ??
        memberOverride?.badge ??
        defaultPreference.badge,
      push:
        channelOverride?.push ?? memberOverride?.push ?? defaultPreference.push,
    };
  };

  return {
    DIRECT_MESSAGE: getEffectiveInboxPreference('DIRECT_MESSAGE'),
    MENTION: getEffectiveInboxPreference('MENTION'),
    ASSIGNED_INPUT: getEffectiveInboxPreference('ASSIGNED_INPUT'),
    ASSIGNED: getEffectiveInboxPreference('ASSIGNED'),
    FOLLOWED: getEffectiveInboxPreference('FOLLOWED'),
  };
};
