import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type ChatReferenceObjectMetadataItem } from '@/ai-chat/message-content/types/ChatReferenceObjectMetadataItem';
import { getDataModelChatReferenceIdentity } from '@/ai-chat/message-content/utils/getDataModelChatReferenceIdentity';
import { getRecordIndexChatReferenceIdentity } from '@/ai-chat/message-content/utils/getRecordIndexChatReferenceIdentity';
import { getSettingsEntityChatReferenceIdentity } from '@/ai-chat/message-content/utils/getSettingsEntityChatReferenceIdentity';
import { getRecordShowParamsFromPath } from '@/side-panel/routing/utils/getRecordShowParamsFromPath';

export const getChatReferenceIdentityFromAppPath = ({
  appPath,
  objectMetadataItems,
}: {
  appPath: string;
  objectMetadataItems: ChatReferenceObjectMetadataItem[];
}): ChatReferenceIdentity | null => {
  const [appPathWithoutHash] = appPath.split('#');
  const recordShowParams = getRecordShowParamsFromPath(appPathWithoutHash);

  if (isDefined(recordShowParams)) {
    return {
      kind: 'record',
      objectNameSingular: recordShowParams.objectNameSingular,
      recordId: recordShowParams.objectRecordId,
    };
  }

  const [pathname, search = ''] = appPathWithoutHash.split('?');

  return (
    getRecordIndexChatReferenceIdentity({
      pathname,
      search,
      objectMetadataItems,
    }) ??
    getDataModelChatReferenceIdentity({ pathname, objectMetadataItems }) ??
    getSettingsEntityChatReferenceIdentity(pathname)
  );
};
