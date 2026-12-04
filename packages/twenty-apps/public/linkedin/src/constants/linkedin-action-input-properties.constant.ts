import { type InputJsonSchema } from 'twenty-sdk/logic-function';

export const LINKEDIN_ACTION_INPUT_PROPERTIES: Record<
  'sender' | 'recipientProfileUrl',
  InputJsonSchema
> = {
  sender: {
    type: 'string',
    label: 'Sender',
    description:
      'The connected LinkedIn account to act from, by its name or handle. Optional when only one account is available. A workflow can act from a workspace-wide account, or from the personal account of the member who runs it manually.',
  },
  recipientProfileUrl: {
    type: 'string',
    label: 'LinkedIn profile',
    description:
      'The LinkedIn profile URL of the person, e.g. https://www.linkedin.com/in/jane-doe, typically the LinkedIn field of a person.',
  },
};
