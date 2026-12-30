import { isValidChatReferenceLabel } from '@/ai/utils/is-valid-chat-reference-label.util';

// MCP servers choose their tool titles, which may hold characters that break a reference
export const formatToolReference = ({
  toolName,
  label,
}: {
  toolName: string;
  label: string;
}): string =>
  `[[tool:${toolName}:${isValidChatReferenceLabel(label) ? label : toolName}]]`;
