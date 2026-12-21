import { isNonEmptyString } from '@sniptt/guards';
import { type Slice } from '@tiptap/pm/model';

import { isImageFile } from '@/advanced-text-editor/utils/isImageFile';

// Word and other office apps put a bitmap of the copied selection next to its HTML.
export const hasTextBesidePastedImages = (files: File[], slice: Slice) =>
  files.every(isImageFile) &&
  isNonEmptyString(
    slice.content.textBetween(0, slice.content.size, ' ').trim(),
  );
