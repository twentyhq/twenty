import { type JSONContent } from '@tiptap/react';

import { findTemplateVariableFallbacksByName } from '@/advanced-text-editor/utils/findTemplateVariableFallbacksByName';

type FindCampaignTemplateVariableFallbacksByNameArgs = {
  subject: string | null;
  activeEmailEditor:
    | { mode: 'rich'; editor: { getJSON: () => JSONContent } }
    | { mode: 'html'; html: string }
    | null;
};

export const findCampaignTemplateVariableFallbacksByName = ({
  subject,
  activeEmailEditor,
}: FindCampaignTemplateVariableFallbacksByNameArgs): Map<string, string> =>
  findTemplateVariableFallbacksByName({
    rawContent: [
      subject ?? '',
      activeEmailEditor?.mode === 'html' ? activeEmailEditor.html : '',
    ].join('\n'),
    editorContent:
      activeEmailEditor?.mode === 'rich'
        ? activeEmailEditor.editor.getJSON()
        : undefined,
  });
