import { type Editor, Extension } from '@tiptap/core';
import { FileHandler } from '@tiptap/extension-file-handler';
import { Plugin } from '@tiptap/pm/state';
import { EMAIL_IMAGE_MIME_TYPES } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type AdvancedTextEditorExtensionContext } from '@/advanced-text-editor/types/AdvancedTextEditorExtensionContext';
import { getPositionAfterCursorBlock } from '@/advanced-text-editor/utils/getPositionAfterCursorBlock';
import { insertUploadingFile } from '@/advanced-text-editor/utils/insertUploadingFile';
import { insertUploadingImage } from '@/advanced-text-editor/utils/insertUploadingImage';
import { isImageFile } from '@/advanced-text-editor/utils/isImageFile';
import { hasTextBesidePastedImages } from '@/advanced-text-editor/utils/hasTextBesidePastedImages';

declare module '@tiptap/core' {
  interface Storage {
    upload: AdvancedTextEditorExtensionContext;
  }
}

export const UploadExtension = Extension.create<
  AdvancedTextEditorExtensionContext,
  AdvancedTextEditorExtensionContext
>({
  name: 'upload',

  addOptions: () => ({
    onImageUpload: undefined,
    onImageUploadError: undefined,
    onFileUpload: undefined,
    onFileUploadError: undefined,
  }),

  addStorage() {
    return {
      onImageUpload: this.options.onImageUpload,
      onImageUploadError: this.options.onImageUploadError,
      onFileUpload: this.options.onFileUpload,
      onFileUploadError: this.options.onFileUploadError,
    };
  },

  addExtensions() {
    if (!hasUploadHandler(this.options)) {
      return [];
    }

    return [
      FileHandler.configure({
        allowedMimeTypes: getAllowedMimeTypes(this.options),
        onDrop: (editor, files, pos) =>
          insertUploadingFiles({ editor, files, pos, options: this.options }),
      }),
    ];
  },

  addProseMirrorPlugins() {
    if (!hasUploadHandler(this.options)) {
      return [];
    }

    const allowedMimeTypes = getAllowedMimeTypes(this.options);

    return [
      new Plugin({
        props: {
          handlePaste: (view, event, slice) => {
            const files = Array.from(event.clipboardData?.files ?? []).filter(
              (file) =>
                !isDefined(allowedMimeTypes) ||
                allowedMimeTypes.includes(file.type),
            );

            if (
              !isNonEmptyArray(files) ||
              hasTextBesidePastedImages(files, slice)
            ) {
              return false;
            }

            event.preventDefault();
            event.stopPropagation();
            insertUploadingFiles({
              editor: this.editor,
              files,
              pos: getPositionAfterCursorBlock(view.state),
              options: this.options,
            });

            return true;
          },
        },
      }),
    ];
  },
});

const hasUploadHandler = ({
  onImageUpload,
  onFileUpload,
}: AdvancedTextEditorExtensionContext) =>
  isDefined(onImageUpload) || isDefined(onFileUpload);

const getAllowedMimeTypes = ({
  onFileUpload,
}: AdvancedTextEditorExtensionContext): string[] | undefined =>
  isDefined(onFileUpload) ? undefined : [...EMAIL_IMAGE_MIME_TYPES];

const insertUploadingFiles = ({
  editor,
  files,
  pos,
  options: {
    onImageUpload,
    onImageUploadError,
    onFileUpload,
    onFileUploadError,
  },
}: {
  editor: Editor;
  files: File[];
  pos: number;
  options: AdvancedTextEditorExtensionContext;
}) =>
  [...files].reverse().forEach((file) => {
    if (isImageFile(file) && isDefined(onImageUpload)) {
      insertUploadingImage({
        editor,
        file,
        pos,
        onImageUpload,
        onImageUploadError,
      });

      return;
    }

    if (!isImageFile(file) && isDefined(onFileUpload)) {
      insertUploadingFile({
        editor,
        file,
        pos,
        onFileUpload,
        onFileUploadError,
      });
    }
  });
