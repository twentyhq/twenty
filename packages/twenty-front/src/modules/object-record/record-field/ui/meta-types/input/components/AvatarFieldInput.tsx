import { useContext } from 'react';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { AvatarFieldInputMenu } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputMenu';
import { FieldInputDropdown } from '@/object-record/record-field/ui/meta-types/input/components/FieldInputDropdown';
import { AVATAR_FIELD_INPUT_DROPDOWN_WIDTH } from '@/object-record/record-field/ui/meta-types/input/constants/AvatarFieldInputDropdownWidth';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

export const AvatarFieldInput = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const { onCancel, onSubmit } = useContext(FieldInputEventContext);

  const instanceId = useAvailableComponentInstanceIdOrThrow(
    RecordFieldComponentInstanceContext,
  );
  const dropdownId = `avatar-field-input-${instanceId}`;

  const setIconPickerVisibleCount = useSetAtomFamilyState(
    iconPickerVisibleCountState,
    dropdownId,
  );

  const fieldValue = useRecordFieldValue<FieldAvatarValue | null>(
    recordId,
    fieldDefinition.metadata.fieldName,
    fieldDefinition,
  );

  const handleDismiss = () => {
    setIconPickerVisibleCount(ICON_PICKER_DEFAULT_VISIBLE_COUNT);
    onCancel?.();
  };

  return (
    <FieldInputDropdown
      onDismiss={handleDismiss}
      width={AVATAR_FIELD_INPUT_DROPDOWN_WIDTH}
      shouldSkipPersist
    >
      <AvatarFieldInputMenu
        dropdownId={dropdownId}
        fieldMetadataId={fieldDefinition.fieldMetadataId}
        avatarValue={fieldValue}
        onAvatarPick={(newValue) => onSubmit?.({ newValue })}
        onColorChange={(newValue) => onSubmit?.({ newValue, skipClose: true })}
      />
    </FieldInputDropdown>
  );
};
