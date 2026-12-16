export const WHATSAPP_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  description:
    'Handle of the connected WhatsApp account to use. Only needed when several accounts are available: the tool then fails and lists their handles.',
};
