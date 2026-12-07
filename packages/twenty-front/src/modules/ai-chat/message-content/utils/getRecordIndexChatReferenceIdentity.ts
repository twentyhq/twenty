import { isNonEmptyString } from '@sniptt/guards';
import { matchPath } from 'react-router-dom';
import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ChatReferenceObjectMetadataItem } from '@/ai-chat/message-content/types/ChatReferenceObjectMetadataItem';

export const getRecordIndexChatReferenceIdentity = ({
  pathname,
  search,
  objectMetadataItems,
}: {
  pathname: string;
  search: string;
  objectMetadataItems: ChatReferenceObjectMetadataItem[];
}): ChatReferenceIdentity | null => {
  const recordIndexMatch = matchPath(AppPath.RecordIndexPage, pathname);

  if (!isDefined(recordIndexMatch)) {
    return null;
  }

  const viewId = new URLSearchParams(search).get('viewId');

  if (isNonEmptyString(viewId)) {
    return { kind: 'view', viewId };
  }

  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.namePlural === recordIndexMatch.params.objectNamePlural,
  );

  return isDefined(objectMetadataItem)
    ? { kind: 'records', objectMetadataId: objectMetadataItem.id }
    : null;
};
