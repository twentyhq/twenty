import {
  escapeMarkdownForChatReference,
  getChatReferenceSegments,
} from 'twenty-shared/ai';
import { PROTECTED_CHAT_REFERENCE_MARKER } from '@/ai-chat/message-content/constants/ProtectedChatReferenceMarker';
import { formatChatReference } from '@/ai-chat/message-content/utils/formatChatReference';
import { getMarkdownTextChatReferences } from 'twenty-shared/markdown';

const escapeChatReferenceBrackets = (reference: string): string =>
  `\\[\\[${reference.slice(2, -2)}\\]\\]`;

// GFM links emails and URLs even when escaped, so a marker goes where a link needs a dot or "://".
const preventMarkdownAutolinks = (escapedDisplayName: string): string =>
  escapedDisplayName
    .replaceAll('\\.', `${PROTECTED_CHAT_REFERENCE_MARKER}\\.`)
    .replaceAll('://', `:${PROTECTED_CHAT_REFERENCE_MARKER}//`);

export const protectChatReferencesForMarkdown = (text: string): string => {
  const unmarkedText = text.replaceAll(PROTECTED_CHAT_REFERENCE_MARKER, '');
  const segments = getChatReferenceSegments(unmarkedText);

  if (segments.length === 1 && typeof segments[0] === 'string') {
    return segments[0];
  }

  const markdownTextReferenceIndexes = new Set(
    getMarkdownTextChatReferences(unmarkedText).map(({ index }) => index),
  );

  return segments
    .map((segment) => {
      if (typeof segment === 'string') {
        return segment;
      }

      if (!markdownTextReferenceIndexes.has(segment.index)) {
        return segment.fullMatch;
      }

      return `${PROTECTED_CHAT_REFERENCE_MARKER}${escapeChatReferenceBrackets(
        formatChatReference({
          ...segment,
          displayName: preventMarkdownAutolinks(
            escapeMarkdownForChatReference(segment.displayName),
          ),
        }),
      )}`;
    })
    .join('');
};
