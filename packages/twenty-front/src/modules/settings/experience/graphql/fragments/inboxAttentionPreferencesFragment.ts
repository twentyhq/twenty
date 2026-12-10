import { gql } from '@apollo/client';

export const INBOX_ATTENTION_PREFERENCES_FRAGMENT = gql`
  fragment InboxAttentionPreferencesFragment on InboxAttentionPreferences {
    member {
      key
      badge
      push
    }
  }
`;
