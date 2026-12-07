import { useMutation } from '@apollo/client/react';
import { type InboxPreferenceScope } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { buildInboxAttentionPreferences } from '@/settings/experience/utils/buildInboxAttentionPreferences';
import { buildInboxPreferenceInputs } from '@/settings/experience/utils/buildInboxPreferenceInputs';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { SetInboxAttentionPreferencesDocument } from '~/generated-metadata/graphql';

export const useInboxMemberPreferences = () => {
  const [currentUserWorkspace, setCurrentUserWorkspace] = useAtomState(
    currentUserWorkspaceState,
  );
  const [setInboxAttentionPreferences] = useMutation(
    SetInboxAttentionPreferencesDocument,
  );
  const memberPreferences: InboxPreferenceScope =
    currentUserWorkspace?.inboxAttentionPreferences?.member ?? {};

  const storeMemberPreferences = (preferences: InboxPreferenceScope) =>
    setCurrentUserWorkspace((previousUserWorkspace) =>
      isDefined(previousUserWorkspace)
        ? {
            ...previousUserWorkspace,
            inboxAttentionPreferences: { member: preferences },
          }
        : previousUserWorkspace,
    );

  const saveMemberPreferences = async (preferences: InboxPreferenceScope) => {
    storeMemberPreferences(preferences);

    try {
      const { data } = await setInboxAttentionPreferences({
        variables: {
          input: { preferences: buildInboxPreferenceInputs(preferences) },
        },
      });
      const savedPreferences =
        data?.setInboxAttentionPreferences.inboxAttentionPreferences;

      if (isDefined(savedPreferences)) {
        storeMemberPreferences(
          buildInboxAttentionPreferences(savedPreferences).member ?? {},
        );
      }
    } catch {
      storeMemberPreferences(memberPreferences);
    }
  };

  return { memberPreferences, saveMemberPreferences };
};
