const PERSISTED_OUTPUT_SCHEMA_TYPES = [
  'AI_AGENT',
  'APP_EVENT',
  'CODE',
  'HTTP_REQUEST',
  'LOGIC_FUNCTION',
  'MCP_TOOL',
  'WEBHOOK',
  'ITERATOR',
];

export const isOutputSchemaPersisted = (stepType: string): boolean =>
  PERSISTED_OUTPUT_SCHEMA_TYPES.includes(stepType);
