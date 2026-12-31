import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import {
  EmojiPicker,
  LightIconButton,
  SegmentedControl,
} from 'twenty-ui/components/input';
import { IconTrash } from 'twenty-ui/icon';
import { Separator } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { AvatarFieldInputBackgroundColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputBackgroundColorPicker';
import { AvatarFieldInputIconColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputIconColorPicker';
import { AvatarFieldInputInlineImage } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputInlineImage';
import { useAvatarFieldInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useAvatarFieldInput';
import { type AvatarFieldInputKind } from '@/object-record/record-field/ui/meta-types/input/types/AvatarFieldInputKind';
import { getAvatarFieldInputInitialKind } from '@/object-record/record-field/ui/meta-types/input/utils/getAvatarFieldInputInitialKind';
import { IconPickerInline } from '@/ui/input/components/IconPickerInline';
import { EMOJIBASE_URL } from '@/ui/input/constants/EmojibaseUrl';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledKindSwitcherRow = styled.div`
  align-items: center;
  display: flex;
  flex: none;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledKindSwitcher = styled.div`
  flex: 1;
  min-width: 0;
`;

type AvatarFieldInputInlineProps = {
  instanceId: string;
};

export const AvatarFieldInputInline = ({
  instanceId,
}: AvatarFieldInputInlineProps) => {
  const { t } = useLingui();
  const {
    currentAvatarValue,
    isUploading,
    selectIcon,
    selectEmoji,
    removeAvatar,
    changeIconColor,
    changeBackgroundColor,
    uploadImage,
    openImageUpload,
  } = useAvatarFieldInput();

  const [activeKind, setActiveKind] = useState<AvatarFieldInputKind>(
    getAvatarFieldInputInitialKind(currentAvatarValue),
  );

  const hasIconOrEmoji =
    isNonEmptyString(currentAvatarValue.iconName) ||
    isNonEmptyString(currentAvatarValue.emoji);

  const backgroundColorPicker = (
    <AvatarFieldInputBackgroundColorPicker
      dropdownId={`${instanceId}-background-color`}
      selectedColor={currentAvatarValue.backgroundColor}
      onColorChange={changeBackgroundColor}
    />
  );

  return (
    <StyledContainer>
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
        {activeKind !== 'image' && hasIconOrEmoji && (
          <LightIconButton
            aria-label={t`Remove`}
            tooltip={t`Remove`}
            onClick={removeAvatar}
          >
            <IconTrash />
          </LightIconButton>
        )}
      </StyledKindSwitcherRow>
      <Separator />
      {activeKind === 'icon' && (
        <IconPickerInline
          instanceId={instanceId}
          selectedIconKey={currentAvatarValue.iconName ?? undefined}
          iconColor={currentAvatarValue.iconColor ?? undefined}
          searchRowActions={
            <>
              <AvatarFieldInputIconColorPicker
                dropdownId={`${instanceId}-icon-color`}
                selectedColor={currentAvatarValue.iconColor}
                onColorChange={changeIconColor}
              />
              {backgroundColorPicker}
            </>
          }
          onChange={({ iconKey }) => selectIcon(iconKey)}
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
        <AvatarFieldInputInlineImage
          imageUrl={currentAvatarValue.files?.[0]?.url}
          isUploading={isUploading}
          onImageDrop={uploadImage}
          onUploadClick={openImageUpload}
          onRemoveClick={removeAvatar}
        />
      )}
      {activeKind !== 'image' && <Separator />}
    </StyledContainer>
  );
};
