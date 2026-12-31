import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { EmojiPicker, SegmentedControl } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconTrash } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { EMOJIBASE_URL } from '@/ui/input/constants/EmojibaseUrl';
import { AvatarFieldInputBackgroundColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputBackgroundColorPicker';
import { AvatarFieldInputIconColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputIconColorPicker';
import { AvatarFieldInputImagePanel } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputImagePanel';
import { AVATAR_FIELD_INPUT_DROPDOWN_WIDTH } from '@/object-record/record-field/ui/meta-types/input/constants/AvatarFieldInputDropdownWidth';
import { useAvatarFieldInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useAvatarFieldInput';
import { type AvatarFieldInputKind } from '@/object-record/record-field/ui/meta-types/input/types/AvatarFieldInputKind';
import { getAvatarFieldInputInitialKind } from '@/object-record/record-field/ui/meta-types/input/utils/getAvatarFieldInputInitialKind';
import { IconPickerMenu } from '@/ui/input/components/IconPickerMenu';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

const StyledKindSwitcherRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledKindSwitcher = styled.div`
  flex: 1;
  min-width: 0;
`;

type AvatarFieldInputMenuProps = {
  dropdownId: string;
};

export const AvatarFieldInputMenu = ({
  dropdownId,
}: AvatarFieldInputMenuProps) => {
  const { t } = useLingui();
  const {
    currentAvatarValue,
    isUploading,
    selectIcon,
    selectEmoji,
    removeAvatar,
    changeIconColor,
    changeBackgroundColor,
    openImageUpload,
  } = useAvatarFieldInput();

  const setIconPickerVisibleCount = useSetAtomFamilyState(
    iconPickerVisibleCountState,
    dropdownId,
  );

  const [activeKind, setActiveKind] = useState<AvatarFieldInputKind>(
    getAvatarFieldInputInitialKind(currentAvatarValue),
  );

  const hasIconOrEmoji =
    isNonEmptyString(currentAvatarValue.iconName) ||
    isNonEmptyString(currentAvatarValue.emoji);

  const handleIconChange = ({ iconKey }: { iconKey: string }) => {
    setIconPickerVisibleCount(ICON_PICKER_DEFAULT_VISIBLE_COUNT);
    selectIcon(iconKey);
  };

  const backgroundColorPicker = (
    <AvatarFieldInputBackgroundColorPicker
      dropdownId={`${dropdownId}-background-color`}
      selectedColor={currentAvatarValue.backgroundColor}
      onColorChange={changeBackgroundColor}
    />
  );

  return (
    <>
      <StyledKindSwitcherRow>
        <StyledKindSwitcher>
          <SegmentedControl
            size="sm"
            fullWidth
            aria-label={t`Avatar type`}
            value={activeKind}
            onValueChange={setActiveKind}
            options={[
              { value: 'icon', label: t`Icon` },
              { value: 'emoji', label: t`Emoji` },
              { value: 'image', label: t`Image` },
            ]}
          />
        </StyledKindSwitcher>
        {activeKind === 'emoji' && backgroundColorPicker}
      </StyledKindSwitcherRow>
      <Dropdown.Separator />
      {activeKind === 'icon' && (
        <IconPickerMenu
          dropdownId={dropdownId}
          dropdownWidth={AVATAR_FIELD_INPUT_DROPDOWN_WIDTH}
          selectedIconKey={currentAvatarValue.iconName ?? undefined}
          iconColor={currentAvatarValue.iconColor ?? undefined}
          searchRowActions={
            <>
              <AvatarFieldInputIconColorPicker
                dropdownId={`${dropdownId}-icon-color`}
                selectedColor={currentAvatarValue.iconColor}
                onColorChange={changeIconColor}
              />
              {backgroundColorPicker}
            </>
          }
          onChange={handleIconChange}
        />
      )}
      {activeKind === 'emoji' && (
        <EmojiPicker
          emojibaseUrl={EMOJIBASE_URL}
          searchLabel={t`Search emojis`}
          loadingLabel={t`Loading emojis`}
          emptyLabel={t`No emoji found`}
          autoFocus
          onEmojiSelect={selectEmoji}
        />
      )}
      {activeKind === 'image' && (
        <AvatarFieldInputImagePanel
          imageUrl={currentAvatarValue.files?.[0]?.url}
          isUploading={isUploading}
          onUploadClick={openImageUpload}
          onRemoveClick={removeAvatar}
        />
      )}
      {activeKind !== 'image' && hasIconOrEmoji && (
        <>
          <Dropdown.Separator />
          <Dropdown.Section>
            <Dropdown.ActionItem
              startIcon={<IconTrash />}
              onClick={removeAvatar}
            >
              {t`Remove`}
            </Dropdown.ActionItem>
          </Dropdown.Section>
        </>
      )}
    </>
  );
};
