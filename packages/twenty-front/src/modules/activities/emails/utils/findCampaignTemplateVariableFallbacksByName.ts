import { isString } from '@sniptt/guards';

import { type ActiveEmailEditor } from '@/activities/emails/types/ActiveEmailEditor';
import { findTemplateVariableFallbacksByName } from '@/advanced-text-editor/utils/findTemplateVariableFallbacksByName';

type FindCampaignTemplateVariableFallbacksByNameArgs = {
  subject: unknown;
  activeEmailEditor: ActiveEmailEditor | null;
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
