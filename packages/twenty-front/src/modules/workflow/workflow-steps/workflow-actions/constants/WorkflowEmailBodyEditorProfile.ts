import { HtmlDocumentNode } from '@/advanced-text-editor/extensions/blocks/HtmlDocumentNode';
import { HtmlNode } from '@/advanced-text-editor/extensions/blocks/HtmlNode';
import { type AdvancedTextEditorProfile } from '@/advanced-text-editor/types/AdvancedTextEditorProfile';
import { buildEmailBodyRichTextExtensions } from '@/advanced-text-editor/utils/buildFullRichTextExtensions';
import { parseUnversionedEmailBodyDocument } from '@/workflow/workflow-steps/workflow-actions/utils/parseUnversionedEmailBodyDocument';
import { WorkflowVariableTag } from '@/workflow/workflow-variables/extensions/WorkflowVariableTag';

export const WORKFLOW_EMAIL_BODY_EDITOR_PROFILE = {
  chrome: 'field',
  variant: 'email',
  minHeight: 200,
  enableFullScreen: true,
  emailSurface: 'designed',
  parseLegacyDocument: parseUnversionedEmailBodyDocument,
  buildExtensions: (context) => [
    ...buildEmailBodyRichTextExtensions(context),
    WorkflowVariableTag,
    HtmlNode.configure({ isInlineEditable: true, defaultHtml: '' }),
    // TODO(@FelixMalfait): remove after 2027-06-11, with stored mixed htmlDocument bodies (see EMAIL_DOCUMENT_SURFACES).
    HtmlDocumentNode.configure({ isInlineEditable: true, defaultHtml: '' }),
  ],
} satisfies AdvancedTextEditorProfile;
