import { type AdvancedTextEditorExtensionContext } from '@/advanced-text-editor/types/AdvancedTextEditorExtensionContext';
import { type AdvancedTextEditorLegacyDocumentParser } from '@/advanced-text-editor/types/AdvancedTextEditorLegacyDocumentParser';
import { type AnyExtension } from '@tiptap/core';
import { type EmailDocumentSurface } from 'twenty-shared/utils';

export type AdvancedTextEditorChrome = 'field' | 'document';

export type AdvancedTextEditorVariant = 'app' | 'email' | 'note' | 'widget';

export type AdvancedTextEditorProfile = {
  chrome: AdvancedTextEditorChrome;
  variant: AdvancedTextEditorVariant;
  minHeight: number;
  enableFullScreen: boolean;
  buildExtensions: (
    context: AdvancedTextEditorExtensionContext,
  ) => AnyExtension[];
  documentExtension?: AnyExtension;
  parseLegacyDocument?: AdvancedTextEditorLegacyDocumentParser;
  emailSurface?: EmailDocumentSurface;
};
