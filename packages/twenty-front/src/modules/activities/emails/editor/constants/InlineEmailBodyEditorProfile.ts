import { type AdvancedTextEditorProfile } from '@/advanced-text-editor/types/AdvancedTextEditorProfile';
import { VariableTag } from '@/advanced-text-editor/extensions/variable-tag/VariableTag';
import { buildEmailBodyRichTextExtensions } from '@/advanced-text-editor/utils/buildFullRichTextExtensions';

export const INLINE_EMAIL_BODY_EDITOR_PROFILE = {
  chrome: 'document',
  variant: 'email',
  minHeight: 120,
  enableFullScreen: true,
  emailSurface: 'message',
  buildExtensions: (context) => [
    ...buildEmailBodyRichTextExtensions(context),
    VariableTag,
  ],
} satisfies AdvancedTextEditorProfile;
