import { type RequestFormField } from 'twenty-shared/ai';
import { ApprovalCard } from 'twenty-ui/components/feedback';

import { ChatFormFields } from '@/ai-chat/tool-calls/components/ChatFormFields';

type ChatFormSubmittedDetailsProps = {
  fields: RequestFormField[];
  values: Record<string, unknown>;
};

export const ChatFormSubmittedDetails = ({
  fields,
  values,
}: ChatFormSubmittedDetailsProps) => (
  <ApprovalCard contentVariant="plain">
    <ChatFormFields fields={fields} values={values} readonly />
  </ApprovalCard>
);
