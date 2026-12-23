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
import { usePersistField } from '@/object-record/record-field/ui/hooks/usePersistField';
import { AvatarFieldInputMenu } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputMenu';
import { AVATAR_FIELD_INPUT_DROPDOWN_WIDTH } from '@/object-record/record-field/ui/meta-types/input/constants/AvatarFieldInputDropdownWidth';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldAvatarValue } from '@/object-record/record-field/ui/types/guards/isFieldAvatarValue';
import { recordStoreFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreFamilySelector';
import { type ObjectRecordIdentifier } from '@/object-record/types/ObjectRecordIdentifier';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

const StyledTrigger = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: inherit;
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
  const dropdownId = `record-identifier-bar-avatar-picker-${objectRecordId}`;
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

  const fieldValue = useAtomFamilySelectorValue(recordStoreFamilySelector, {
    recordId: objectRecordId,
    fieldName: avatarFieldMetadataItem.name,
  });

  const persistAvatarValue = (avatarValue: FieldAvatarValue) =>
    persistField({
      recordId: objectRecordId,
      fieldDefinition: formatFieldMetadataItemAsFieldDefinition({
        field: avatarFieldMetadataItem,
        objectMetadataItem,
      }),
      valueToPersist: avatarValue,
    });

  const recordAvatar = (
    <RecordAvatar
      recordChipData={{
        recordId: objectRecordId,
        name: recordIdentifier?.name ?? '',
        avatarShape: recordIdentifier?.avatarShape ?? 'rounded-square',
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
        <AvatarFieldInputMenu
          dropdownId={dropdownId}
          fieldMetadataId={avatarFieldMetadataItem.id}
          avatarValue={isFieldAvatarValue(fieldValue) ? fieldValue : null}
          onAvatarPick={(avatarValue) => {
            persistAvatarValue(avatarValue);
            closeDropdown(dropdownId);
          }}
          onColorChange={persistAvatarValue}
        />
      </DropdownContent>
    </DropdownRoot>
  );
};
