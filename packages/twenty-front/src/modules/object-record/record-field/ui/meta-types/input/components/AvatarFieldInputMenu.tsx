import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useContext, useState } from 'react';
import { CORE_PICTURE_MIME_TYPES } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { EmojiPicker, SegmentedControl } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCircle, IconColorSwatch, IconTrash } from 'twenty-ui/icon';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import { type ThemeColor, themeCssVariables } from 'twenty-ui/theme';

import { EMOJIBASE_URL } from '@/ui/input/constants/EmojibaseUrl';
import { useFileUpload } from '@/file-upload/hooks/useFileUpload';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { useUploadFilesFieldFile } from '@/object-record/record-field/ui/meta-types/hooks/useUploadFilesFieldFile';
import { AvatarFieldInputColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputColorPicker';
import { AvatarFieldInputImagePanel } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputImagePanel';
import { AVATAR_FIELD_INPUT_DROPDOWN_WIDTH } from '@/object-record/record-field/ui/meta-types/input/constants/AvatarFieldInputDropdownWidth';
import { type AvatarFieldInputKind } from '@/object-record/record-field/ui/meta-types/input/types/AvatarFieldInputKind';
import { getAvatarFieldInputInitialKind } from '@/object-record/record-field/ui/meta-types/input/utils/getAvatarFieldInputInitialKind';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';
import { IconPickerMenu } from '@/ui/input/components/IconPickerMenu';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

const CLEARED_AVATAR_KINDS = { iconName: null, emoji: null, files: null };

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
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const { onSubmit } = useContext(FieldInputEventContext);
  const { openFileUpload } = useFileUpload();
  const { uploadFile } = useUploadFilesFieldFile();

  const setIconPickerVisibleCount = useSetAtomFamilyState(
    iconPickerVisibleCountState,
    dropdownId,
  );

  const avatarValue = useRecordFieldValue<FieldAvatarValue | null>(
    recordId,
    fieldDefinition.metadata.fieldName,
    fieldDefinition,
  );

  const [colorsPickedBeforeGlyph, setColorsPickedBeforeGlyph] = useState<
    Pick<FieldAvatarValue, 'iconColor' | 'backgroundColor'>
  >({ iconColor: null, backgroundColor: null });

  const hasIconOrEmoji =
    isNonEmptyString(avatarValue?.iconName) ||
    isNonEmptyString(avatarValue?.emoji);
  const hasGlyph = hasIconOrEmoji || isNonEmptyArray(avatarValue?.files);
  const colors = hasGlyph
    ? {
        iconColor: avatarValue?.iconColor ?? null,
        backgroundColor: avatarValue?.backgroundColor ?? null,
      }
    : colorsPickedBeforeGlyph;

  const currentAvatarValue: FieldAvatarValue = {
    ...colors,
    iconName: avatarValue?.iconName ?? null,
    emoji: avatarValue?.emoji ?? null,
    files: avatarValue?.files ?? null,
  };

  const [activeKind, setActiveKind] = useState<AvatarFieldInputKind>(
    getAvatarFieldInputInitialKind(currentAvatarValue),
  );
  const [isUploading, setIsUploading] = useState(false);

  const submitAndClose = (newValue: FieldAvatarValue) =>
    onSubmit?.({ newValue });

  const submitAndStayOpen = (newValue: FieldAvatarValue) =>
    onSubmit?.({ newValue, skipClose: true });

  const handleIconChange = ({ iconKey }: { iconKey: string }) => {
    setIconPickerVisibleCount(ICON_PICKER_DEFAULT_VISIBLE_COUNT);
    submitAndClose({
      ...currentAvatarValue,
      ...CLEARED_AVATAR_KINDS,
      iconName: iconKey,
    });
  };

  const handleEmojiSelect = (emoji: string) => {
    submitAndClose({ ...currentAvatarValue, ...CLEARED_AVATAR_KINDS, emoji });
  };

  const handleRemove = () => {
    submitAndClose({ ...currentAvatarValue, ...CLEARED_AVATAR_KINDS });
  };

  // A value without an icon, an emoji or an image is stored as null, colors included
  const changeColors = (
    changedColors: Partial<
      Pick<FieldAvatarValue, 'iconColor' | 'backgroundColor'>
    >,
  ) => {
    if (!hasGlyph) {
      setColorsPickedBeforeGlyph({ ...colors, ...changedColors });

      return;
    }

    submitAndStayOpen({ ...currentAvatarValue, ...changedColors });
  };

  const handleIconColorChange = (iconColor: ThemeColor | null) => {
    changeColors({ iconColor });
  };

  const handleBackgroundColorChange = (backgroundColor: ThemeColor | null) => {
    changeColors({ backgroundColor });
  };

  const uploadImage = async (selectedFiles: File[]) => {
    const [selectedFile] = selectedFiles;

    if (!isDefined(selectedFile)) {
      return;
    }

    setIsUploading(true);

    try {
      const uploadedFile = await uploadFile(
        selectedFile,
        fieldDefinition.fieldMetadataId,
      );

      submitAndClose({
        ...currentAvatarValue,
        ...CLEARED_AVATAR_KINDS,
        files: [{ fileId: uploadedFile.fileId, label: uploadedFile.label }],
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadClick = () => {
    openFileUpload({
      multiple: false,
      accept: CORE_PICTURE_MIME_TYPES.join(','),
      onUpload: uploadImage,
    });
  };

  const iconColorPicker = (
    <AvatarFieldInputColorPicker
      dropdownId={`${dropdownId}-icon-color`}
      label={t`Icon color`}
      emptyColorLabel={t`Default`}
      emptyColorIcon={<IconColorSwatch />}
      triggerIcon={
        <ColoredIcon
          Icon={IconColorSwatch}
          color={currentAvatarValue.iconColor}
        />
      }
      selectedColor={currentAvatarValue.iconColor}
      onColorChange={handleIconColorChange}
    />
  );

  const backgroundColorPicker = (
    <AvatarFieldInputColorPicker
      dropdownId={`${dropdownId}-background-color`}
      label={t`Background color`}
      emptyColorLabel={t`No background`}
      emptyColorIcon={<IconCircle />}
      triggerIcon={
        isDefined(currentAvatarValue.backgroundColor) ? (
          <ColorSample
            colorName={currentAvatarValue.backgroundColor}
            size="md"
          />
        ) : (
          <IconCircle />
        )
      }
      selectedColor={currentAvatarValue.backgroundColor}
      onColorChange={handleBackgroundColorChange}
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
              {iconColorPicker}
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
          onEmojiSelect={handleEmojiSelect}
        />
      )}
      {activeKind === 'image' && (
        <AvatarFieldInputImagePanel
          imageUrl={currentAvatarValue.files?.[0]?.url}
          isUploading={isUploading}
          onUploadClick={handleUploadClick}
          onRemoveClick={handleRemove}
        />
      )}
      {activeKind !== 'image' && hasIconOrEmoji && (
        <>
          <Dropdown.Separator />
          <Dropdown.Section>
            <Dropdown.ActionItem
              startIcon={<IconTrash />}
              onClick={handleRemove}
            >
              {t`Remove`}
            </Dropdown.ActionItem>
          </Dropdown.Section>
        </>
      )}
    </>
  );
};
