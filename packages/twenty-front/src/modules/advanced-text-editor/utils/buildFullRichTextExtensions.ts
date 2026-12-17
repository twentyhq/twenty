import { Blockquote } from '@/advanced-text-editor/extensions/blockquote/Blockquote';
import { EmptyBlockHint } from '@/advanced-text-editor/extensions/empty-block-hint/EmptyBlockHint';
import { ResizableImage } from '@/advanced-text-editor/extensions/resizable-image/ResizableImage';
import { SlashCommand } from '@/advanced-text-editor/extensions/slash-command/SlashCommand';
import { UploadExtension } from '@/advanced-text-editor/extensions/upload/UploadExtension';
import { VariableTag } from '@/advanced-text-editor/extensions/variable-tag/VariableTag';
import { type AdvancedTextEditorExtensionContext } from '@/advanced-text-editor/types/AdvancedTextEditorExtensionContext';
import { type AnyExtension } from '@tiptap/core';
import { Bold } from '@tiptap/extension-bold';
import { Heading } from '@tiptap/extension-heading';
import { Italic } from '@tiptap/extension-italic';
import { Link } from '@tiptap/extension-link';
import { ListKit } from '@tiptap/extension-list';
import { Strike } from '@tiptap/extension-strike';
import { TableKit } from '@tiptap/extension-table';
import { Underline } from '@tiptap/extension-underline';

const buildRichTextExtensions = ({
  context,
  listKit,
}: {
  context: AdvancedTextEditorExtensionContext;
  listKit: AnyExtension;
}): AnyExtension[] => [
  Bold,
  Italic,
  Strike,
  Underline,
  Heading.configure({ levels: [1, 2, 3] }),
  listKit,
  Blockquote,
  Link.configure({ openOnClick: false }),
  ResizableImage,
  UploadExtension.configure({
    onImageUpload: context.onImageUpload,
    onImageUploadError: context.onImageUploadError,
  }),
  SlashCommand,
  EmptyBlockHint,
];

export const buildFullRichTextExtensions = (
  context: AdvancedTextEditorExtensionContext,
): AnyExtension[] =>
  buildRichTextExtensions({
    context,
    listKit: ListKit.configure({ taskItem: false, taskList: false }),
  });

export const buildEmailBodyRichTextExtensions = (
  context: AdvancedTextEditorExtensionContext,
): AnyExtension[] => [
  ...buildRichTextExtensions({
    context,
    listKit: ListKit.configure({ taskItem: { nested: true } }),
  }),
  TableKit,
];

export const buildFullRichTextWithVariableTagExtensions = (
  context: AdvancedTextEditorExtensionContext,
): AnyExtension[] => [...buildFullRichTextExtensions(context), VariableTag];
