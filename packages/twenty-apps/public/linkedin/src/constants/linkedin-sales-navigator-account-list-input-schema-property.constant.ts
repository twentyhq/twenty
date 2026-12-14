import { LINKEDIN_LIST_SALES_NAVIGATOR_ACCOUNT_LIST_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const LINKEDIN_SALES_NAVIGATOR_ACCOUNT_LIST_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  label: 'Account list',
  optionsLogicFunctionUniversalIdentifier:
    LINKEDIN_LIST_SALES_NAVIGATOR_ACCOUNT_LIST_OPTIONS_UNIVERSAL_IDENTIFIER,
};
