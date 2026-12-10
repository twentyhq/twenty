import { WHATSAPP_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const WHATSAPP_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  label: 'Send from',
  optionsLogicFunctionUniversalIdentifier:
    WHATSAPP_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER,
};
