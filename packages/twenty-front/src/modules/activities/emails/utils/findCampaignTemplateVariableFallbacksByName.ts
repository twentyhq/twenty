import { isString } from '@sniptt/guards';
import { type JSONContent } from '@tiptap/react';

import { findTemplateVariableFallbacksByName } from '@/advanced-text-editor/utils/findTemplateVariableFallbacksByName';

type FindCampaignTemplateVariableFallbacksByNameArgs = {
  subject: unknown;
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
      isString(subject) ? subject : '',
      activeEmailEditor?.mode === 'html' ? activeEmailEditor.html : '',
    ].join('\n'),
    editorContent:
      activeEmailEditor?.mode === 'rich'
        ? activeEmailEditor.editor.getJSON()
        : undefined,
  });
