import { useStore } from 'jotai';
import { useContext } from 'react';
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
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const CLEARED_AVATAR_KINDS = { iconName: null, emoji: null, files: null };

export const useAvatarFieldInput = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const { onSubmit } = useContext(FieldInputEventContext);
  const { openFileUpload } = useFileUpload();
  const { uploadFile } = useUploadFilesFieldFile();
  const store = useStore();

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
