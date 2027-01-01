import { isDefined } from 'twenty-shared/utils';

import { useContextStoreObjectMetadataItem } from '@/context-store/hooks/useContextStoreObjectMetadataItem';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { getAvatarImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getAvatarImageIdentifierFieldMetadataItem';
import { SidePanelChangeRecordAvatarInput } from '@/side-panel/pages/change-record-avatar/components/SidePanelChangeRecordAvatarInput';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const SidePanelChangeRecordAvatarPage = () => {
  const sidePanelPageInstanceId = useAvailableComponentInstanceIdOrThrow(
    SidePanelPageComponentInstanceContext,
  );

  const { objectMetadataItem } = useContextStoreObjectMetadataItem(
    sidePanelPageInstanceId,
  );

  const contextStoreTargetedRecordsRule = useAtomComponentStateValue(
    contextStoreTargetedRecordsRuleComponentState,
    sidePanelPageInstanceId,
  );

  const recordId =
    contextStoreTargetedRecordsRule.mode === 'selection'
      ? contextStoreTargetedRecordsRule.selectedRecordIds[0]
      : undefined;

  if (!isDefined(objectMetadataItem) || !isDefined(recordId)) {
    return null;
  }

  const avatarFieldMetadataItem =
    getAvatarImageIdentifierFieldMetadataItem(objectMetadataItem);

  if (!isDefined(avatarFieldMetadataItem)) {
    return null;
  }

  return (
    <SidePanelChangeRecordAvatarInput
      instanceId={sidePanelPageInstanceId}
      objectMetadataItem={objectMetadataItem}
      recordId={recordId}
      avatarFieldMetadataItem={avatarFieldMetadataItem}
    />
  );
};
