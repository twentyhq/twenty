import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  AVATAR_PROPERTIES_BY_SIZE,
  Avatar,
  type AvatarShape,
} from 'twenty-ui/primitives/data-display';
import { type ThemeColor, themeCssVariables } from 'twenty-ui/theme';
import { parseThemeColor } from 'twenty-ui/utilities';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useUpdateOneRecord } from '@/object-record/hooks/useUpdateOneRecord';
import { useIsRecordFieldReadOnly } from '@/object-record/read-only/hooks/useIsRecordFieldReadOnly';
import { type FieldIconValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldIconValue } from '@/object-record/record-field/ui/types/guards/isFieldIconValue';
import { RecordIdentifierBarIcon } from '@/object-record/record-show/components/RecordIdentifierBarIcon';
import { recordStoreFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreFamilySelector';
import { IconPickerMenu } from '@/ui/input/components/IconPickerMenu';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { ICON_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/ui/input/components/constants/IconPickerDropdownContentWidth';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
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
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 1px;
  }
`;

type RecordIdentifierBarIconPickerProps = {
  objectNameSingular: string;
  objectRecordId: string;
  iconFieldMetadataItem: Pick<FieldMetadataItem, 'id' | 'name'>;
  recordName: string;
  avatarShape: AvatarShape;
  avatarSize: 'md' | 'lg';
};

export const RecordIdentifierBarIconPicker = ({
  objectNameSingular,
  objectRecordId,
  iconFieldMetadataItem,
  recordName,
  avatarShape,
  avatarSize,
}: RecordIdentifierBarIconPickerProps) => {
  const { t } = useLingui();
  const dropdownId = useId();
  const setIconPickerVisibleCount = useSetAtomFamilyState(
    iconPickerVisibleCountState,
    dropdownId,
  );

  const { updateOneRecord } = useUpdateOneRecord();
  const { objectMetadataItem } = useObjectMetadataItem({ objectNameSingular });

  const isIconFieldReadOnly = useIsRecordFieldReadOnly({
    recordId: objectRecordId,
    objectMetadataId: objectMetadataItem.id,
    fieldMetadataId: iconFieldMetadataItem.id,
  });

  const fieldValue = useAtomFamilySelectorValue(recordStoreFamilySelector, {
    recordId: objectRecordId,
    fieldName: iconFieldMetadataItem.name,
  });

  const storedIconValue = isFieldIconValue(fieldValue) ? fieldValue : null;

  const currentIconValue: FieldIconValue = {
    name: storedIconValue?.name ?? null,
    color: storedIconValue?.color ?? null,
    backgroundColor: storedIconValue?.backgroundColor ?? null,
  };

  const persistIconValue = (iconValueUpdate: Partial<FieldIconValue>) =>
    updateOneRecord({
      objectNameSingular,
      idToUpdate: objectRecordId,
      updateOneRecordInput: {
        [iconFieldMetadataItem.name]: {
          ...currentIconValue,
          ...iconValueUpdate,
        },
      },
    });

  const recordPicture = isNonEmptyString(currentIconValue.name) ? (
    <RecordIdentifierBarIcon
      avatarIcon={{
        name: currentIconValue.name,
        color: currentIconValue.color,
        backgroundColor: currentIconValue.backgroundColor,
      }}
    />
  ) : (
    <Avatar
      name={recordName}
      colorSeed={objectRecordId}
      shape={avatarShape}
      size={avatarSize}
    />
  );

  if (isIconFieldReadOnly) {
    return recordPicture;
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
        aria-label={t`Choose icon`}
      >
        {recordPicture}
      </Dropdown.Trigger>
      <DropdownContent
        aria-label={t`Choose icon`}
        align="start"
        width={ICON_PICKER_DROPDOWN_CONTENT_WIDTH}
      >
        <IconPickerMenu
          dropdownId={dropdownId}
          selectedIconKey={currentIconValue.name ?? undefined}
          onChange={({ iconKey }) => persistIconValue({ name: iconKey })}
          iconColorPicker={{
            selectedColor: parseThemeColor(currentIconValue.color),
            onColorChange: (color: ThemeColor) => persistIconValue({ color }),
          }}
        />
      </DropdownContent>
    </DropdownRoot>
  );
};
