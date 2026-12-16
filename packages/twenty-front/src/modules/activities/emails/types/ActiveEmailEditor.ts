import { type Editor } from '@tiptap/core';

import { type EmailHtmlInsertionTarget } from '@/activities/emails/types/EmailHtmlInsertionTarget';

// The mode actions open the editor's own confirmation; they are absent where HTML mode isn't offered.
export type ActiveEmailEditor =
  | { mode: 'rich'; editor: Editor; switchToHtml?: () => void }
  | ({ mode: 'html'; discardHtml?: () => void } & EmailHtmlInsertionTarget);
