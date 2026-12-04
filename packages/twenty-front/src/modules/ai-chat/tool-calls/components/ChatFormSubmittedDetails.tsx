import { type RequestFormField } from 'twenty-shared/ai';
import { ApprovalCard } from 'twenty-ui/components/feedback';

import { ChatFormFields } from '@/ai-chat/tool-calls/components/ChatFormFields';

type AiChatFormSubmittedDetailsProps = {
  fields: RequestFormField[];
  values: Record<string, unknown>;
};

export const ChatFormSubmittedDetails = ({
  fields,
  values,
}: AiChatFormSubmittedDetailsProps) => (
  <ApprovalCard contentVariant="plain">
    <ChatFormFields fields={fields} values={values} readonly />
  </ApprovalCard>
);
