import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useNavigateToAdjacentRecord } from '@/object-record/record-show/hooks/useNavigateToAdjacentRecord';
import { useAdjacentRecordId } from '@/object-record/record-show/hooks/useAdjacentRecordId';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

export const NavigateToPreviousRecordSingleRecordCommand = () => {
  const { objectMetadataItem, selectedRecords } =
    useHeadlessCommandContextApi();

  const recordId = selectedRecords[0]?.id;

  if (!isDefined(recordId) || !isDefined(objectMetadataItem)) {
    throw new Error(
      doNotTranslate(
        'Record ID and object metadata are required to navigate to previous record',
      ),
    );
  }

  const { adjacentRecordId, isLoading } = useAdjacentRecordId({
    objectNameSingular: objectMetadataItem.nameSingular,
    objectRecordId: recordId,
    direction: 'previous',
  });
  const navigateToAdjacentRecord = useNavigateToAdjacentRecord({
    objectNameSingular: objectMetadataItem.nameSingular,
    objectRecordId: recordId,
  });

  return (
    <HeadlessEngineCommandWrapperEffect
      execute={() => navigateToAdjacentRecord(adjacentRecordId)}
      ready={!isLoading}
    />
  );
};
