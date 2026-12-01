import { type RequestFormField } from 'twenty-shared/ai';
import { AskCard } from 'twenty-ui/components/feedback';

import { AiChatFormFields } from '@/ai-chat/tool-calls/components/AiChatFormFields';

type AiChatFormSubmittedDetailsProps = {
  fields: RequestFormField[];
  values: Record<string, unknown>;
};

export const AiChatFormSubmittedDetails = ({
  fields,
  values,
}: AiChatFormSubmittedDetailsProps) => (
  <AskCard contentVariant="plain">
    <AiChatFormFields fields={fields} values={values} readonly />
  </AskCard>
);
