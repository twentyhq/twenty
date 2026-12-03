import { isString } from '@sniptt/guards';

import { getChatReferenceSegments } from '@/ai/utils/get-chat-reference-segments.util';

export const getChatReferencePlainText = (text: string): string =>
  getChatReferenceSegments(text)
    .map((segment) => (isString(segment) ? segment : segment.displayName))
    .join('');
