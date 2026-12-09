import { useStore } from 'jotai';

import { useSaveInboxMemberPreferences } from '@/settings/experience/hooks/useSaveInboxMemberPreferences';
import { inboxMemberPreferencesSelector } from '@/settings/experience/states/inboxMemberPreferencesSelector';
import { type InboxPreferenceChange } from '@/settings/experience/types/InboxPreferenceChange';
import { buildInboxPreferenceScopeWithChange } from '@/settings/experience/utils/buildInboxPreferenceScopeWithChange';

export const useSaveInboxPreferenceChange = () => {
  const store = useStore();
  const { saveInboxMemberPreferences } = useSaveInboxMemberPreferences();

  const saveInboxPreferenceChange = ({ key, change }: InboxPreferenceChange) =>
    saveInboxMemberPreferences(
      buildInboxPreferenceScopeWithChange({
        scope: store.get(inboxMemberPreferencesSelector.atom),
        key,
        change,
      }),
    );

  return { saveInboxPreferenceChange };
};
