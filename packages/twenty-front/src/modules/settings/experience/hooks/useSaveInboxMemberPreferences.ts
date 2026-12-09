import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { type InboxPreferenceScope } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useRefreshInboxAttention } from '@/inbox/hooks/useRefreshInboxAttention';
import { inboxMemberPreferencesSelector } from '@/settings/experience/states/inboxMemberPreferencesSelector';
import { pendingInboxMemberPreferencesState } from '@/settings/experience/states/pendingInboxMemberPreferencesState';
import { buildInboxPreferenceInputs } from '@/settings/experience/utils/buildInboxPreferenceInputs';
import { SetInboxAttentionPreferencesDocument } from '~/generated-metadata/graphql';

export const useSaveInboxMemberPreferences = () => {
  const { enqueueToast } = useToast();
  const store = useStore();
  const [setInboxAttentionPreferences] = useMutation(
    SetInboxAttentionPreferencesDocument,
  );
  const { refreshInboxAttention } = useRefreshInboxAttention();

  const setStoredMemberPreferences = (
    memberPreferences: InboxPreferenceScope,
  ) =>
    store.set(currentUserWorkspaceState.atom, (userWorkspace) =>
      isDefined(userWorkspace)
        ? {
            ...userWorkspace,
            inboxAttentionPreferences: { member: memberPreferences },
          }
        : userWorkspace,
    );

  const sendMemberPreferences = async ({
    memberPreferences,
    lastSavedMemberPreferences,
  }: {
    memberPreferences: InboxPreferenceScope;
    lastSavedMemberPreferences: InboxPreferenceScope;
  }): Promise<void> => {
    try {
      await setInboxAttentionPreferences({
        variables: {
          input: { preferences: buildInboxPreferenceInputs(memberPreferences) },
        },
      });
    } catch (error) {
      store.set(pendingInboxMemberPreferencesState.atom, null);
      setStoredMemberPreferences(lastSavedMemberPreferences);
      enqueueToast(getToastOptionsFromError({ error }));

      return;
    }

    const pendingMemberPreferences = store.get(
      pendingInboxMemberPreferencesState.atom,
    );

    if (
      !isDefined(pendingMemberPreferences) ||
      pendingMemberPreferences === memberPreferences
    ) {
      store.set(pendingInboxMemberPreferencesState.atom, null);
      refreshInboxAttention();

      return;
    }

    await sendMemberPreferences({
      memberPreferences: pendingMemberPreferences,
      lastSavedMemberPreferences: memberPreferences,
    });
  };

  const saveInboxMemberPreferences = async (
    memberPreferences: InboxPreferenceScope,
  ) => {
    const storedMemberPreferences = store.get(
      inboxMemberPreferencesSelector.atom,
    );
    const pendingMemberPreferences = store.get(
      pendingInboxMemberPreferencesState.atom,
    );

    store.set(pendingInboxMemberPreferencesState.atom, memberPreferences);
    setStoredMemberPreferences(memberPreferences);

    if (!isDefined(pendingMemberPreferences)) {
      await sendMemberPreferences({
        memberPreferences,
        lastSavedMemberPreferences: storedMemberPreferences,
      });
    }
  };

  return { saveInboxMemberPreferences };
};
