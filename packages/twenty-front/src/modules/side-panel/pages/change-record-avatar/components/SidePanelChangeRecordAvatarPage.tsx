import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { useContextStoreObjectMetadataItem } from '@/context-store/hooks/useContextStoreObjectMetadataItem';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { getAvatarImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getAvatarImageIdentifierFieldMetadataItem';
import { RecordIdentifierBarAvatarPicker } from '@/object-record/record-show/components/RecordIdentifierBarAvatarPicker';
import { recordStoreIdentifierFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreIdentifierFamilySelector';
import { getChangeRecordAvatarDropdownId } from '@/side-panel/pages/change-record-avatar/utils/getChangeRecordAvatarDropdownId';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { HeaderIdentifier } from '@/ui/layout/page/components/HeaderIdentifier';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledContainer = styled.div`
  padding: ${themeCssVariables.spacing[3]};
`;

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

  const allowRequestsToTwentyIcons = useAtomStateValue(
    allowRequestsToTwentyIconsState,
  );

  const recordIdentifier = useAtomFamilySelectorValue(
    recordStoreIdentifierFamilySelector,
    { recordId: recordId ?? '', allowRequestsToTwentyIcons },
  );

  if (!isDefined(objectMetadataItem) || !isDefined(recordId)) {
    return null;
  }

  const avatarFieldMetadataItem =
    getAvatarImageIdentifierFieldMetadataItem(objectMetadataItem);

  if (!isDefined(avatarFieldMetadataItem)) {
    return null;
  }

  return (
    <StyledContainer>
      <HeaderIdentifier
        icon={
          <RecordIdentifierBarAvatarPicker
            dropdownId={getChangeRecordAvatarDropdownId(
              sidePanelPageInstanceId,
            )}
            objectNameSingular={objectMetadataItem.nameSingular}
            objectRecordId={recordId}
            avatarFieldMetadataItem={avatarFieldMetadataItem}
            recordIdentifier={recordIdentifier}
            avatarSize="md"
          />
        }
        title={recordIdentifier?.name ?? ''}
      />
    </StyledContainer>
  );
};
