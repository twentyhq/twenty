import { isDefined } from 'twenty-shared/utils';

import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { recordStoreIdentifierFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreIdentifierFamilySelector';
import { getRecordAvatarDataFromObjectRecordIdentifier } from '@/object-record/utils/getRecordAvatarDataFromObjectRecordIdentifier';
import { HeaderIdentifier } from '@/ui/layout/page/components/HeaderIdentifier';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type SidePanelChangeRecordAvatarInfoProps = {
  sidePanelPageInstanceId: string;
  title: string;
};

export const SidePanelChangeRecordAvatarInfo = ({
  sidePanelPageInstanceId,
  title,
}: SidePanelChangeRecordAvatarInfoProps) => {
  const contextStoreTargetedRecordsRule = useAtomComponentStateValue(
    contextStoreTargetedRecordsRuleComponentState,
    sidePanelPageInstanceId,
  );

  const recordId =
    contextStoreTargetedRecordsRule.mode === 'selection'
      ? contextStoreTargetedRecordsRule.selectedRecordIds[0]
      : undefined;

  const allowRequestsToTwentyIcons = useAtomStateValue(
    allowRequestsToTwentyIconsState,
  );

  const recordIdentifier = useAtomFamilySelectorValue(
    recordStoreIdentifierFamilySelector,
    { recordId: recordId ?? '', allowRequestsToTwentyIcons },
  );

  if (!isDefined(recordId)) {
    return <HeaderIdentifier title={title} />;
  }

  return (
    <HeaderIdentifier
      icon={
        <RecordAvatar
          recordChipData={getRecordAvatarDataFromObjectRecordIdentifier(
            recordIdentifier ?? { id: recordId, name: '' },
          )}
          size="md"
        />
      }
      title={title}
    />
  );
};
