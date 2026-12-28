import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { canReadAiChatThreads } from '@/ai-chat/threads/utils/canReadAiChatThreads';
import { useCanSyncInbox } from '@/inbox/hooks/useCanSyncInbox';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useInboxThreadSyncStatus = () => {
  const canSyncInbox = useCanSyncInbox();
  const chatObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName: StandardObjectNameSingular.InboxThread,
      objectNameType: 'singular',
    },
  );
  const chatObjectPermissions = useObjectPermissionsForObject(
    chatObjectMetadataItem?.id ?? '',
  );

  const canLoadChatThreads =
    isDefined(chatObjectMetadataItem) &&
    canReadAiChatThreads({
      hasAiChatAccess: canSyncInbox,
      readableFields: chatObjectMetadataItem.readableFields,
      objectRecordsPermissions: chatObjectPermissions,
    });

  return { canLoadChatThreads };
};
