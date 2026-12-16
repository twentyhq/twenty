import { emailBodyInputSchema, isValidUuid } from 'twenty-shared/utils';
import { workflowFileSchema } from 'twenty-shared/workflow';
import { z } from 'zod';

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
  body: emailBodyInputSchema.describe(
    'The email body. Write it as an email document, {"type":"doc","content":[...]}, using the blocks the schema lists: paragraphs, headings, bullet and ordered lists, blockquotes and images, with bold, italic, underline, strike and link marks. A blank line is {"type":"paragraph"} and a line break inside a paragraph is {"type":"hardBreak"}. For plain text with nothing to format, {"type":"text","text":"Hi Alice,\\n\\nThanks"} keeps its line breaks. Write real values: {{...}} placeholders are sent literally.',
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
