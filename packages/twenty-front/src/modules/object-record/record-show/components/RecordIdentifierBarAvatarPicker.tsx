import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { AVATAR_PROPERTIES_BY_SIZE } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { useIsRecordFieldReadOnly } from '@/object-record/read-only/hooks/useIsRecordFieldReadOnly';
import {
  FieldContext,
  type GenericFieldContextType,
} from '@/object-record/record-field/ui/contexts/FieldContext';
import {
  FieldInputEventContext,
  type FieldInputEvent,
} from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { usePersistField } from '@/object-record/record-field/ui/hooks/usePersistField';
import { AvatarFieldInputMenu } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputMenu';
import { AVATAR_FIELD_INPUT_DROPDOWN_WIDTH } from '@/object-record/record-field/ui/meta-types/input/constants/AvatarFieldInputDropdownWidth';
import { type ObjectRecordIdentifier } from '@/object-record/types/ObjectRecordIdentifier';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

const StyledTrigger = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: ${themeCssVariables.border.radius.rounded};
  color: inherit;
  corner-shape: round;
  cursor: pointer;
  display: flex;
  height: ${AVATAR_PROPERTIES_BY_SIZE.lg.width};
  justify-content: center;
  padding: 0;
  width: ${AVATAR_PROPERTIES_BY_SIZE.lg.width};

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }
`;

type RecordIdentifierBarAvatarPickerProps = {
  objectNameSingular: string;
  objectRecordId: string;
  avatarFieldMetadataItem: FieldMetadataItem;
  recordIdentifier: ObjectRecordIdentifier | null;
  avatarSize: 'md' | 'lg';
};

export const RecordIdentifierBarAvatarPicker = ({
  objectNameSingular,
  objectRecordId,
  avatarFieldMetadataItem,
  recordIdentifier,
  avatarSize,
}: RecordIdentifierBarAvatarPickerProps) => {
  const { t } = useLingui();
  const dropdownId = usePanePageScopedId(
    `record-identifier-bar-avatar-picker-${objectRecordId}`,
  );
  const { closeDropdown } = useCloseDropdown();
  const setIconPickerVisibleCount = useSetAtomFamilyState(
    iconPickerVisibleCountState,
    dropdownId,
  );

  const { objectMetadataItem } = useObjectMetadataItem({ objectNameSingular });
  const persistField = usePersistField({
    objectMetadataItemId: objectMetadataItem.id,
  });

  const isAvatarFieldReadOnly = useIsRecordFieldReadOnly({
    recordId: objectRecordId,
    objectMetadataId: objectMetadataItem.id,
    fieldMetadataId: avatarFieldMetadataItem.id,
  });

  const avatarFieldContextValue: GenericFieldContextType = {
    recordId: objectRecordId,
    isLabelIdentifier: false,
    isRecordFieldReadOnly: isAvatarFieldReadOnly,
    fieldDefinition: formatFieldMetadataItemAsFieldDefinition({
      field: avatarFieldMetadataItem,
      objectMetadataItem,
    }),
  };

  const handleSubmit: FieldInputEvent = ({ newValue, skipClose }) => {
    persistField({
      recordId: objectRecordId,
      fieldDefinition: avatarFieldContextValue.fieldDefinition,
      valueToPersist: newValue,
    });

    if (!skipClose) {
      closeDropdown(dropdownId);
    }
  };

  const recordAvatar = (
    <RecordAvatar
      recordChipData={{
        recordId: objectRecordId,
        name: recordIdentifier?.name ?? '',
        avatarShape: recordIdentifier?.avatarShape ?? 'circle',
        avatarUrl: recordIdentifier?.avatarUrl ?? '',
        avatarGlyph: recordIdentifier?.avatarGlyph,
      }}
      size={avatarSize}
    />
  );

  if (isAvatarFieldReadOnly) {
    return recordAvatar;
  }

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="picker"
      onOpenChange={(open) => {
        if (open) {
          setIconPickerVisibleCount(ICON_PICKER_DEFAULT_VISIBLE_COUNT);
        }
      }}
    >
      <Dropdown.Trigger
        render={<StyledTrigger type="button" />}
        aria-label={t`Change avatar`}
      >
        {recordAvatar}
      </Dropdown.Trigger>
      <DropdownContent
        aria-label={t`Avatar`}
        align="start"
        width={AVATAR_FIELD_INPUT_DROPDOWN_WIDTH}
      >
        <FieldContext.Provider value={avatarFieldContextValue}>
          <FieldInputEventContext.Provider value={{ onSubmit: handleSubmit }}>
            <AvatarFieldInputMenu dropdownId={dropdownId} />
          </FieldInputEventContext.Provider>
        </FieldContext.Provider>
      </DropdownContent>
    </DropdownRoot>
  );
};
