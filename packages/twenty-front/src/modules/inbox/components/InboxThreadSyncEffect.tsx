import { useInboxThreadSyncStatus } from '@/inbox/hooks/useInboxThreadSyncStatus';
import { InboxThreadListSyncEffect } from '@/inbox/components/InboxThreadListSyncEffect';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const InboxThreadSyncEffect = () => {
  const { canLoadChatThreads } = useInboxThreadSyncStatus();
  const areFieldMetadataItemsLoaded = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'fieldMetadataItems',
  );

  if (!areFieldMetadataItemsLoaded || !canLoadChatThreads) {
    return null;
  }

  return <InboxThreadListSyncEffect />;
};
