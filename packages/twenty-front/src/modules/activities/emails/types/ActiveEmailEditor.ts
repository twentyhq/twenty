import { type Editor } from '@tiptap/core';

import { type EmailHtmlInsertionTarget } from '@/activities/emails/types/EmailHtmlInsertionTarget';

export type ActiveEmailEditor =
  | { mode: 'rich'; editor: Editor }
  | ({ mode: 'html' } & EmailHtmlInsertionTarget);
