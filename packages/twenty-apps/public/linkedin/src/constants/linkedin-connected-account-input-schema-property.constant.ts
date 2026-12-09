import { LINKEDIN_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  label: 'Send from (manual runs only)',
  optionsLogicFunctionUniversalIdentifier:
    LINKEDIN_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER,
};
