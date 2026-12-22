import { useLingui } from '@lingui/react/macro';
import { useCallback, useRef } from 'react';
import { type DropdownDismissEvent } from 'twenty-ui/components/navigation';
import { LightButton } from 'twenty-ui/components/input';
import { IconFilter, IconPlus } from 'twenty-ui/icon';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { ObjectFilterDropdownComponentInstanceContext } from '@/object-record/object-filter-dropdown/states/contexts/ObjectFilterDropdownComponentInstanceContext';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { FILTER_CHIP_MENU_COLLISION_AVOIDANCE } from '@/object-record/record-filter/constants/FilterChipMenuCollisionAvoidance';
import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { EditableFilterChipFieldMenu } from '@/views/editable-chip/components/EditableFilterChipFieldMenu';
import { useStartRecordFilterInViewBar } from '@/views/hooks/useStartRecordFilterInViewBar';
import { getViewBarAddFilterDropdownId } from '@/views/utils/getViewBarAddFilterDropdownId';

export const ViewBarDetailsAddFilterButton = () => {
  const { t } = useLingui();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const addFilterDropdownId = getViewBarAddFilterDropdownId(recordIndexId);

  const chipRef = useRef<HTMLDivElement>(null);
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    addFilterDropdownId,
  );

  const { openDropdown } = useOpenDropdown();
  const { closeDropdown } = useCloseDropdown();

  const setObjectFilterDropdownSearchInput = useSetAtomComponentState(
    objectFilterDropdownSearchInputComponentState,
    addFilterDropdownId,
  );
  const { startRecordFilterInViewBar } = useStartRecordFilterInViewBar();

  const openFieldMenu = () => {
    setObjectFilterDropdownSearchInput('');
    openDropdown({ dropdownComponentInstanceIdFromProps: addFilterDropdownId });
  };

  const closeFieldMenu = () => closeDropdown(addFilterDropdownId);

  const handleInteractOutside = (event: DropdownDismissEvent) => {
    if (chipRef.current?.contains(event.target) ?? false) {
      event.preventDefault();
    }
  };

  const handleChipRef = useCallback((node: HTMLDivElement | null) => {
    chipRef.current = node;
    node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, []);

  const handleFieldSelect = (fieldMetadataItem: FieldMetadataItem) => {
    closeFieldMenu();
    startRecordFilterInViewBar({ fieldMetadataItem });
  };

  if (!isDropdownOpen) {
    return (
      <LightButton
        emphasis="subtle"
        onClick={openFieldMenu}
        startIcon={<IconPlus />}
      >{t`Add filter`}</LightButton>
    );
  }

  return (
    <ObjectFilterDropdownComponentInstanceContext.Provider
      value={{ instanceId: addFilterDropdownId }}
    >
      <RecordFilterChip
        ref={handleChipRef}
        fieldLabel={t`Select field`}
        valueLabel=""
        Icon={IconFilter}
        onSegmentClick={openFieldMenu}
        openedSegment="field"
        onRemove={closeFieldMenu}
      />
      <DropdownRoot
        dropdownId={addFilterDropdownId}
        type="picker"
        onInteractOutside={handleInteractOutside}
      >
        <DropdownContent
          anchor={chipRef}
          sideOffset={8}
          collisionAvoidance={FILTER_CHIP_MENU_COLLISION_AVOIDANCE}
          finalFocus={false}
          width={GenericDropdownContentWidth.Large}
          aria-label={t`Add filter`}
        >
          <EditableFilterChipFieldMenu onFieldSelect={handleFieldSelect} />
        </DropdownContent>
      </DropdownRoot>
    </ObjectFilterDropdownComponentInstanceContext.Provider>
  );
};
