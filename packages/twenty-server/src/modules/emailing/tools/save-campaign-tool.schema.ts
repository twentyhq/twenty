import { emailDocumentSchema, isValidUuid } from 'twenty-shared/utils';
import { z } from 'zod';

export const SaveCampaignToolInputZodSchema = z.strictObject({
  id: z
    .string()
    .refine((value) => isValidUuid(value))
    .optional()
    .describe(
      'Omit to create a new draft campaign. Provide the UUID of an existing messageCampaign record to edit it; when the user refers to the campaign they are viewing, take it from the browsing context.',
    ),
  copyFromId: z
    .uuid()
    .optional()
    .describe(
      'Creates the new draft as a copy of this campaign, in any status: its subject, body, sender, list and unsubscribe topic, named "<name> (Copy)". Other arguments override the copied values. Not with id.',
    ),
  name: z
    .string()
    .min(1)
    .max(255)
    .optional()
    .describe('The internal campaign name shown in the campaign list.'),
  subject: z
    .string()
    .max(998)
    .optional()
    .describe(
      'The email subject line. Supports the same {{variables}} as the body.',
    ),
  fromAddress: z
    .email()
    .optional()
    .describe(
      'The sender address. Its domain must be a verified sending domain before the campaign can be sent.',
    ),
  listId: z
    .uuid()
    .optional()
    .describe('The UUID of the messageList record the campaign is sent to.'),
  unsubscribeTopicId: z
    .uuid()
    .optional()
    .describe(
      'The UUID of an unsubscribe topic from list_unsubscribe_topics. Recipients unsubscribed from it are skipped.',
    ),
  body: emailDocumentSchema
    .optional()
    .describe(
      'The full email document that replaces the campaign body. ' +
        'A document is {type: "doc", content: [...blocks]}. Blocks: paragraph and heading (level 1-3) hold inline text, variableTag chips ({attrs: {variable: "{{name.firstName}}"}}) and hardBreak; section wraps blocks in a styled band; columns holds 2-4 column children; button is a call-to-action with an href; image, divider, bulletList/orderedList and html (a raw HTML snippet among the blocks) complete the set. ' +
        'An image shows an uploaded png, jpeg, gif or webp file when attrs.fileId is its file id (a file attached to the chat or returned by complete_file_upload) with src set to "". For a file on a record, leave fileId out and set attrs.src to the url of the file, copied exactly from the record. For any other picture, set attrs.src to its public https URL. Never put a placeholder or a made-up address in src: if you have no file and no URL, leave the image out and ask the user for it. ' +
        'Only when the user asks for a hand-written HTML email, use HTML mode: the content is a single {type: "htmlDocument", attrs: {html: "<!doctype html>..."}} block, never mixed with other blocks. ' +
        'Style attributes are objects of camelCase CSS properties, e.g. {"paddingTop": "12px", "backgroundColor": "#f4f4f5"}. Use longhand box properties (paddingTop/Right/Bottom/Left). ' +
        'Per-recipient variables reference person fields by path, e.g. {{name.firstName}}, {{name.lastName}}, {{jobTitle}} or any custom person text, number, boolean, date, select or rating field; {{fullName}} and {{personId}} also work. Email and phone fields are not variables. They apply in text, button and link URLs and raw HTML, and unknown names are rejected with the available list. ' +
        'Give a variable a fallback for recipients whose value is empty with the Liquid default filter, e.g. {{name.firstName | default: "there"}}; the fallback is double-quoted and a double quote inside it is written \\". Any other double-brace syntax is rejected as malformed. ' +
        'To modify an existing body, read the record first, edit the parsed document and send the whole result back.',
    ),
});

export type SaveCampaignToolInput = z.infer<
  typeof SaveCampaignToolInputZodSchema
>;
