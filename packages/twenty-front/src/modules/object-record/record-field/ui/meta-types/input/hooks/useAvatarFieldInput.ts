import { useStore } from 'jotai';
import { useContext, useState } from 'react';
import { CORE_PICTURE_MIME_TYPES } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type ThemeColor } from 'twenty-ui/theme';
import { v4 } from 'uuid';

import { useFileUpload } from '@/file-upload/hooks/useFileUpload';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { useUploadFilesFieldFile } from '@/object-record/record-field/ui/meta-types/hooks/useUploadFilesFieldFile';
import { avatarFieldInputPendingUploadIdState } from '@/object-record/record-field/ui/states/avatarFieldInputPendingUploadIdState';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldValueEmpty } from '@/object-record/record-field/ui/utils/isFieldValueEmpty';
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

type AvatarFieldInputColors = Partial<
  Pick<FieldAvatarValue, 'iconColor' | 'backgroundColor'>
>;

const CLEARED_AVATAR_KINDS = { iconName: null, emoji: null, files: null };
const CLEARED_AVATAR_VALUE: FieldAvatarValue = {
  ...CLEARED_AVATAR_KINDS,
  iconColor: null,
  backgroundColor: null,
};

export const useAvatarFieldInput = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const { onSubmit } = useContext(FieldInputEventContext);
  const { openFileUpload } = useFileUpload();
  const { uploadFile } = useUploadFilesFieldFile();
  const store = useStore();
  const [colorsHeldUntilGlyphIsChosen, setColorsHeldUntilGlyphIsChosen] =
    useState<AvatarFieldInputColors>({});

  const pendingUploadIdFamilyKey = {
    recordId,
    fieldName: fieldDefinition.metadata.fieldName,
  };
  const pendingUploadIdAtom = avatarFieldInputPendingUploadIdState.atomFamily(
    pendingUploadIdFamilyKey,
  );
  const avatarFieldInputPendingUploadId = useAtomFamilyStateValue(
    avatarFieldInputPendingUploadIdState,
    pendingUploadIdFamilyKey,
  );
  const isUploading = isDefined(avatarFieldInputPendingUploadId);

  const avatarValue = useRecordFieldValue<FieldAvatarValue | null>(
    recordId,
    fieldDefinition.metadata.fieldName,
    fieldDefinition,
  );

  const savedAvatarValue: FieldAvatarValue = {
    iconName: avatarValue?.iconName ?? null,
    iconColor: avatarValue?.iconColor ?? null,
    emoji: avatarValue?.emoji ?? null,
    backgroundColor: avatarValue?.backgroundColor ?? null,
    files: avatarValue?.files ?? null,
  };

  const hasSavedGlyph = !isFieldValueEmpty({
    fieldDefinition,
    fieldValue: savedAvatarValue,
  });

  const currentAvatarValue: FieldAvatarValue = {
    ...savedAvatarValue,
    ...colorsHeldUntilGlyphIsChosen,
  };

  const submitAndClose = (newValue: FieldAvatarValue) => {
    setColorsHeldUntilGlyphIsChosen({});
    onSubmit?.({ newValue });
  };

  const submitAndStayOpen = (newValue: FieldAvatarValue) => {
    setColorsHeldUntilGlyphIsChosen({});
    onSubmit?.({ newValue, skipClose: true });
  };

  const discardPendingUpload = () => store.set(pendingUploadIdAtom, null);

  const selectIcon = (iconName: string) => {
    discardPendingUpload();
    submitAndClose({
      ...currentAvatarValue,
      ...CLEARED_AVATAR_KINDS,
      iconName,
    });
  };

  const selectEmoji = (emoji: string) => {
    discardPendingUpload();
    submitAndClose({ ...currentAvatarValue, ...CLEARED_AVATAR_KINDS, emoji });
  };

  const removeAvatar = () => {
    discardPendingUpload();
    submitAndClose(CLEARED_AVATAR_VALUE);
  };

  const changeColors = (changedColors: AvatarFieldInputColors) => {
    if (!hasSavedGlyph) {
      setColorsHeldUntilGlyphIsChosen((heldColors) => ({
        ...heldColors,
        ...changedColors,
      }));
      return;
    }

    submitAndStayOpen({ ...currentAvatarValue, ...changedColors });
  };

  const changeIconColor = (iconColor: ThemeColor | null) =>
    changeColors({ iconColor });

  const changeBackgroundColor = (backgroundColor: ThemeColor | null) =>
    changeColors({ backgroundColor });

  const uploadImage = async (selectedFiles: File[]) => {
    const [selectedFile] = selectedFiles;

    if (!isDefined(selectedFile)) {
      return;
    }

    const uploadId = v4();

    store.set(pendingUploadIdAtom, uploadId);

    try {
      const uploadedFile = await uploadFile(
        selectedFile,
        fieldDefinition.fieldMetadataId,
      );

      if (store.get(pendingUploadIdAtom) !== uploadId) {
        return;
      }

      submitAndClose({
        ...currentAvatarValue,
        ...CLEARED_AVATAR_KINDS,
        files: [{ fileId: uploadedFile.fileId, label: uploadedFile.label }],
      });
    } finally {
      if (store.get(pendingUploadIdAtom) === uploadId) {
        discardPendingUpload();
      }
    }
  };

  const openImageUpload = () => {
    openFileUpload({
      multiple: false,
      accept: CORE_PICTURE_MIME_TYPES.join(','),
      onUpload: uploadImage,
    });
  };

  return {
    currentAvatarValue,
    isUploading,
    selectIcon,
    selectEmoji,
    removeAvatar,
    changeIconColor,
    changeBackgroundColor,
    uploadImage,
    openImageUpload,
  };
};
