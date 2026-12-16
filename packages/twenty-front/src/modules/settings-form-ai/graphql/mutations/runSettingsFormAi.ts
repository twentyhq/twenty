import { gql } from '@apollo/client';

export const RUN_SETTINGS_FORM_AI = gql`
  mutation RunSettingsFormAi($input: RunSettingsFormAiInput!) {
    runSettingsFormAi(input: $input) {
      success
      text
      error
      formUpdate
    }
  }
`;
