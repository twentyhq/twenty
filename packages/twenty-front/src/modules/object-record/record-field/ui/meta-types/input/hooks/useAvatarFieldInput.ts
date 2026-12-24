import { useContext, useState } from 'react';
import { CORE_PICTURE_MIME_TYPES } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type ThemeColor } from 'twenty-ui/theme';

import { useFileUpload } from '@/file-upload/hooks/useFileUpload';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { useUploadFilesFieldFile } from '@/object-record/record-field/ui/meta-types/hooks/useUploadFilesFieldFile';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';

const CLEARED_AVATAR_KINDS = { iconName: null, emoji: null, files: null };

export const useAvatarFieldInput = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const { onSubmit } = useContext(FieldInputEventContext);
  const { openFileUpload } = useFileUpload();
  const { uploadFile } = useUploadFilesFieldFile();
  const [isUploading, setIsUploading] = useState(false);

  const avatarValue = useRecordFieldValue<FieldAvatarValue | null>(
    recordId,
    fieldDefinition.metadata.fieldName,
    fieldDefinition,
  );

  const currentAvatarValue: FieldAvatarValue = {
    iconName: avatarValue?.iconName ?? null,
    iconColor: avatarValue?.iconColor ?? null,
    emoji: avatarValue?.emoji ?? null,
    backgroundColor: avatarValue?.backgroundColor ?? null,
    files: avatarValue?.files ?? null,
  };

  const submitAndClose = (newValue: FieldAvatarValue) =>
    onSubmit?.({ newValue });

  const submitAndStayOpen = (newValue: FieldAvatarValue) =>
    onSubmit?.({ newValue, skipClose: true });

  const selectIcon = (iconName: string) => {
    submitAndClose({
      ...currentAvatarValue,
      ...CLEARED_AVATAR_KINDS,
      iconName,
    });
  };

  const selectEmoji = (emoji: string) => {
    submitAndClose({ ...currentAvatarValue, ...CLEARED_AVATAR_KINDS, emoji });
  };

  const removeAvatar = () => {
    submitAndClose({ ...currentAvatarValue, ...CLEARED_AVATAR_KINDS });
  };

  const changeIconColor = (iconColor: ThemeColor | null) => {
    submitAndStayOpen({ ...currentAvatarValue, iconColor });
  };

  const changeBackgroundColor = (backgroundColor: ThemeColor | null) => {
    submitAndStayOpen({ ...currentAvatarValue, backgroundColor });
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
