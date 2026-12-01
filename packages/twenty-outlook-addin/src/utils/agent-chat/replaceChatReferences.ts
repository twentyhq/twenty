import { isString } from '@sniptt/guards';
import {
  getChatReferenceSegments,
  isAgentChatAssistantReference,
} from 'twenty-shared/ai';
import { getMarkdownTextChatReferences } from 'twenty-shared/markdown';

import { getRecordUrl } from '../records/getRecordUrl';

const escapeLinkText = (text: string) => text.replace(/([\\[\]])/g, '\\$1');

const replaceReference = ({
  reference,
  frontendUrl,
}: {
  reference: string;
  frontendUrl: string;
}): string =>
  getChatReferenceSegments(reference)
    .map((segment) => {
      if (isString(segment)) {
        return segment;
      }

      const label = escapeLinkText(segment.displayName);

      if (segment.kind !== 'record' || isAgentChatAssistantReference(segment)) {
        return label;
      }

      const recordUrl = getRecordUrl({
        frontendUrl,
        objectName: segment.objectNameSingular,
        recordId: segment.recordId,
      });

      return `[${label}](${recordUrl})`;
    })
    .join('');

// The agent mentions records as [[record:…]] tokens; people should read the record's name.
// Only mentions in prose are replaced, found with the same markdown lexer as the web chat.
export const replaceChatReferences = ({
  text,
  frontendUrl,
}: {
  text: string;
  frontendUrl: string;
}): string => {
  let replacedText = '';
  let lastIndex = 0;

  for (const { fullMatch, index } of getMarkdownTextChatReferences(text)) {
    replacedText += text.slice(lastIndex, index);
    replacedText += replaceReference({ reference: fullMatch, frontendUrl });
    lastIndex = index + fullMatch.length;
  }

  return replacedText + text.slice(lastIndex);
};
