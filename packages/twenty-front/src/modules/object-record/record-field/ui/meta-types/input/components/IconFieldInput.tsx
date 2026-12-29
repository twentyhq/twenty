import { useContext } from 'react';

import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { IconFieldInputMenu } from '@/object-record/record-field/ui/meta-types/input/components/IconFieldInputMenu';
import { FieldInputDropdown } from '@/object-record/record-field/ui/meta-types/input/components/FieldInputDropdown';
import { ICON_FIELD_INPUT_DROPDOWN_WIDTH } from '@/object-record/record-field/ui/meta-types/input/constants/IconFieldInputDropdownWidth';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

export const IconFieldInput = () => {
  const { onCancel } = useContext(FieldInputEventContext);

  const instanceId = useAvailableComponentInstanceIdOrThrow(
    RecordFieldComponentInstanceContext,
  );
  const dropdownId = `icon-field-input-${instanceId}`;

  const setIconPickerVisibleCount = useSetAtomFamilyState(
    iconPickerVisibleCountState,
    dropdownId,
  );

  const handleDismiss = () => {
    setIconPickerVisibleCount(ICON_PICKER_DEFAULT_VISIBLE_COUNT);
    onCancel?.();
  };

  return (
    <FieldInputDropdown
      onDismiss={handleDismiss}
      width={ICON_FIELD_INPUT_DROPDOWN_WIDTH}
      shouldSkipPersist
    >
      <IconFieldInputMenu dropdownId={dropdownId} />
    </FieldInputDropdown>
  );
};
