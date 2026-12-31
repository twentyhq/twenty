import { isDefined } from 'twenty-shared/utils';

import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useOpenChangeRecordAvatarInSidePanel } from '@/side-panel/hooks/useOpenChangeRecordAvatarInSidePanel';

export const ChangeRecordAvatarSingleRecordCommand = () => {
  const { objectMetadataItem, selectedRecords } =
    useHeadlessCommandContextApi();
  const { openChangeRecordAvatarInSidePanel } =
    useOpenChangeRecordAvatarInSidePanel();

  const handleExecute = async () => {
    const [record] = selectedRecords;

    if (isDefined(objectMetadataItem) && isDefined(record)) {
      await openChangeRecordAvatarInSidePanel({
        objectMetadataItemId: objectMetadataItem.id,
        recordId: record.id,
      });
    }
  };

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};
