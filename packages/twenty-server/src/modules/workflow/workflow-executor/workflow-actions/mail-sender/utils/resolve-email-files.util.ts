import { type EmailAttachment } from 'twenty-shared/types';
import { resolveInput } from 'twenty-shared/utils';

import { toEmailAttachments } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/utils/to-email-attachments.util';

export const resolveEmailFiles = (
  files: unknown,
  context: Record<string, unknown>,
): EmailAttachment[] => toEmailAttachments(resolveInput(files, context));
