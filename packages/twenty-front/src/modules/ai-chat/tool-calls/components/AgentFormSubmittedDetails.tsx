import { type RequestFormField } from 'twenty-shared/ai';
import { ApprovalCard } from 'twenty-ui/components/feedback';

import { AgentFormFields } from '@/ai-chat/tool-calls/components/AgentFormFields';

type AgentFormSubmittedDetailsProps = {
  fields: RequestFormField[];
  values: Record<string, unknown>;
};

export const AgentFormSubmittedDetails = ({
  fields,
  values,
}: AgentFormSubmittedDetailsProps) => (
  <ApprovalCard contentVariant="plain">
    <AgentFormFields fields={fields} values={values} readonly />
  </ApprovalCard>
);
