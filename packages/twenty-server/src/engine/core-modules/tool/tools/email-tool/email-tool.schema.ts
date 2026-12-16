import { isValidUuid, messageEmailDocumentSchema } from 'twenty-shared/utils';
import { workflowFileSchema } from 'twenty-shared/workflow';
import { z } from 'zod';

import { buildEmailBodyInputSchema } from 'src/engine/core-modules/email/utils/build-email-body-input-schema.util';

const EmailRecipientsZodSchema = z.object({
  to: z
    .string()
    .describe('Comma-separated recipient email addresses (To)')
    .default(''),
  cc: z
    .string()
    .describe('Comma-separated CC email addresses')
    .optional()
    .default(''),
  bcc: z
    .string()
    .describe('Comma-separated BCC email addresses')
    .optional()
    .default(''),
});

export const EmailToolInputZodSchema = z.strictObject({
  recipients: EmailRecipientsZodSchema.describe(
    'Recipients object with to, cc, and bcc fields (comma-separated)',
  ),
  subject: z.string().describe('The email subject line'),
  body: buildEmailBodyInputSchema('message').describe(
    'The email body, as a list of blocks. A text block holds Markdown: paragraphs, # to ### headings, bullet, numbered and "- [ ]" checklists, > quotes, tables, **bold**, *italic*, ~~strike~~ and [links](https://example.com). A single line break stays a line break. An image block shows a picture from its public https URL. Write real values: {{...}} placeholders are sent literally. Example: {"blocks":[{"type":"text","markdown":"Hi Alice,\\n\\nThanks for the call."}]}',
  ),
  connectedAccountId: z
    .string()
    .refine((val) => isValidUuid(val))
    .describe(
      'The UUID of the connected account to send the email from. When the user has not said which address to send from, call list_connected_accounts first: if it returns exactly one account use that id, and if it returns several ask the user which one before sending. Leave blank only when no account id could be determined.',
    )
    .optional(),
  fromHandle: z
    .string()
    .describe(
      'The address to send from. Must be the connected account handle or one of its verified aliases. Leave blank to send from the connected account handle.',
    )
    .optional(),
  files: z
    .array(workflowFileSchema)
    .describe('Array of file objects to attach to the email')
    .optional()
    .default([]),
  inReplyTo: z
    .string()
    .describe(
      'The RFC 2822 Message-ID of an existing email to reply to. When provided, the email is sent as a reply in the same thread.',
    )
    .optional(),
});

// an approved call carries the document the person reviewed, and maybe edited, in the approval card
export const ApprovedEmailToolInputZodSchema = EmailToolInputZodSchema.extend({
  body: messageEmailDocumentSchema,
});
