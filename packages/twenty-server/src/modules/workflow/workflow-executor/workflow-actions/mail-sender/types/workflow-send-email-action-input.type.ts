import { type EmailAttachment } from 'twenty-shared/types';

import { type WorkflowSendEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export type WorkflowSendEmailActionInput = Omit<
  WorkflowSendEmailAction['settings']['input'],
  'files'
> & { files?: EmailAttachment[] };
