import { isString } from '@sniptt/guards';
import { getChatReferenceSegments } from 'twenty-shared/ai';

import { getRecordUrl } from '../records/getRecordUrl';

const escapeLinkText = (text: string) => text.replace(/([\\[\]])/g, '\\$1');

// The agent mentions records as [[record:…]] tokens; people should read the record's name
export const replaceChatReferences = ({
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

      return segment.kind === 'record'
        ? `[${label}](${getRecordUrl({
            frontendUrl,
            objectName: segment.objectNameSingular,
            recordId: segment.recordId,
          })})`
        : label;
    })
    .join('');
