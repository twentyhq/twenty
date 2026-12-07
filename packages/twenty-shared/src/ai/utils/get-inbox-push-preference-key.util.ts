import { INBOX_PREFERENCE_DEFINITIONS } from '@/ai/constants/inbox-preference-definitions.const';
import {
  INBOX_PREFERENCE_KEYS,
  type InboxPreferenceKey,
} from '@/ai/constants/inbox-preference-keys.const';
import { type InboxEffectivePreferences } from '@/ai/types/InboxEffectivePreferences';
import { type InboxPushNews } from '@/ai/types/InboxPushNews';
import { type InboxThreadAttention } from '@/ai/types/InboxThreadAttention';
import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';
import { isDefined } from '@/utils/validation/isDefined';

const isInboxPreferenceKeyApplyingToPush = ({
  key,
  attention,
}: {
  key: InboxPreferenceKey;
  attention: Pick<InboxThreadAttention, 'need' | 'reasons'>;
}): boolean => {
  switch (key) {
    case 'ASSIGNED_INPUT':
      return attention.need === 'INPUT';
    case 'FOLLOWED':
      return true;
    default:
      return attention.reasons.includes(key);
  }
};

export const getInboxPushPreferenceKey = ({
  attention,
  news,
  effectivePreferences,
}: {
  attention: Pick<InboxThreadAttention, 'need' | 'reasons'>;
  news: InboxPushNews[];
  effectivePreferences: InboxEffectivePreferences;
}): InboxPreferenceKey | null => {
  if (!isNonEmptyArray(attention.reasons)) {
    return null;
  }

  const preferenceKey = INBOX_PREFERENCE_KEYS.find((key) => {
    const pushedOn: readonly InboxPushNews[] =
      INBOX_PREFERENCE_DEFINITIONS[key].pushedOn;

    return (
      isInboxPreferenceKeyApplyingToPush({ key, attention }) &&
      news.some((newsItem) => pushedOn.includes(newsItem))
    );
  });

  return isDefined(preferenceKey) && effectivePreferences[preferenceKey].push
    ? preferenceKey
    : null;
};
