import { gql } from '@apollo/client';

import { INBOX_ATTENTION_PREFERENCES_FRAGMENT } from '@/settings/experience/graphql/fragments/inboxAttentionPreferencesFragment';

export const SET_INBOX_ATTENTION_PREFERENCES = gql`
  mutation SetInboxAttentionPreferences(
    $input: SetInboxAttentionPreferencesInput!
  ) {
    setInboxAttentionPreferences(input: $input) {
      id
      inboxAttentionPreferences {
        ...InboxAttentionPreferencesFragment
      }
    }
  }
  ${INBOX_ATTENTION_PREFERENCES_FRAGMENT}
`;
