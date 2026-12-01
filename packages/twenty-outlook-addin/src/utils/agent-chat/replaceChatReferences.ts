import { isString } from '@sniptt/guards';
import {
  getChatReferenceSegments,
  isAgentChatAssistantReference,
} from 'twenty-shared/ai';

import { getRecordUrl } from '../records/getRecordUrl';

const escapeLinkText = (text: string) => text.replace(/([\\[\]])/g, '\\$1');

// Code spans and fenced blocks are shown as written, so tokens inside them are left alone
const CODE_PATTERN = /(```[\s\S]*?```|`[^`\n]*`)/;

const replaceReferencesInProse = ({
  text,
  frontendUrl,
}: {
  text: string;
  frontendUrl: string;
}): string =>
  getChatReferenceSegments(text)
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

// The agent mentions records as [[record:…]] tokens; people should read the record's name
export const replaceChatReferences = ({
  text,
  frontendUrl,
}: {
  text: string;
  frontendUrl: string;
}): string =>
  text
    .split(CODE_PATTERN)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : replaceReferencesInProse({ text: part, frontendUrl }),
    )
    .join('');
