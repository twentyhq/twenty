import { useContext } from 'react';
import { type ThemeColor } from 'twenty-ui/theme';
import { parseThemeColor } from 'twenty-ui/utilities';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { FieldInputDropdown } from '@/object-record/record-field/ui/meta-types/input/components/FieldInputDropdown';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { type FieldIconValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { IconPickerMenu } from '@/ui/input/components/IconPickerMenu';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { ICON_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/ui/input/components/constants/IconPickerDropdownContentWidth';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

export const IconFieldInput = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const { onCancel, onSubmit } = useContext(FieldInputEventContext);

  const instanceId = useAvailableComponentInstanceIdOrThrow(
    RecordFieldComponentInstanceContext,
  );
  const dropdownId = `icon-field-input-${instanceId}`;

  const setIconPickerVisibleCount = useSetAtomFamilyState(
    iconPickerVisibleCountState,
    dropdownId,
  );

  const fieldValue = useRecordFieldValue<FieldIconValue | null>(
    recordId,
    fieldDefinition.metadata.fieldName,
    fieldDefinition,
  );

  const currentIconValue: FieldIconValue = {
    name: fieldValue?.name ?? null,
    color: fieldValue?.color ?? null,
    backgroundColor: fieldValue?.backgroundColor ?? null,
  };

  const handleDismiss = () => {
    setIconPickerVisibleCount(ICON_PICKER_DEFAULT_VISIBLE_COUNT);
    onCancel?.();
  };

  const handleIconChange = ({ iconKey }: { iconKey: string }) => {
    setIconPickerVisibleCount(ICON_PICKER_DEFAULT_VISIBLE_COUNT);
    onSubmit?.({ newValue: { ...currentIconValue, name: iconKey } });
  };

  const handleColorChange = (color: ThemeColor) => {
    onSubmit?.({
      newValue: { ...currentIconValue, color },
      skipClose: true,
    });
  };

  return (
    <FieldInputDropdown
      onDismiss={handleDismiss}
      width={ICON_PICKER_DROPDOWN_CONTENT_WIDTH}
      shouldSkipPersist
    >
      <IconPickerMenu
        dropdownId={dropdownId}
        selectedIconKey={currentIconValue.name ?? undefined}
        onChange={handleIconChange}
        iconColorPicker={{
          selectedColor: parseThemeColor(currentIconValue.color),
          onColorChange: handleColorChange,
        }}
      />
    </FieldInputDropdown>
  );
};
