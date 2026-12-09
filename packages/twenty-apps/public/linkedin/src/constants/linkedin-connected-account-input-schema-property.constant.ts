import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';

export const LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  label: 'Send from',
  optionsSource: {
    type: 'myConnectedAccounts' as const,
    connectionProviderName: LINKEDIN_PROVIDER_NAME,
  },
};
