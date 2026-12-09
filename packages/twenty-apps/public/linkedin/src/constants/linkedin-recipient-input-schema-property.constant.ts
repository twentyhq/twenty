import { LINKEDIN_LIST_RECIPIENT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const LINKEDIN_RECIPIENT_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  label: 'Recipient LinkedIn profile',
  optionsLogicFunctionUniversalIdentifier:
    LINKEDIN_LIST_RECIPIENT_OPTIONS_UNIVERSAL_IDENTIFIER,
};
